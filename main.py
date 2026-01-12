from fastapi import FastAPI, Depends, HTTPException, status, Request
from fastapi.responses import RedirectResponse
from fastapi.security import OAuth2PasswordRequestForm
from sqlmodel import Session, select
from sqlalchemy.orm import selectinload
import database, models, schemas, security
from datetime import timedelta
from contextlib import asynccontextmanager
from fastapi.middleware.cors import CORSMiddleware
import random
import json
import shortuuid
from typing import List
import stripe
import logging
import os
from dotenv import load_dotenv

load_dotenv()

# --- --- --- --- --- --- --- --- --- --- --- --- --- --- --- --- --- ---
# SECURE STRIPE CONFIG
# --- --- --- --- --- --- --- --- --- --- --- --- --- --- --- --- --- ---
STRIPE_API_KEY = os.getenv("STRIPE_API_KEY")
STRIPE_WEBHOOK_SECRET = os.getenv("STRIPE_WEBHOOK_SECRET")
FRONTEND_URL = os.getenv("FRONTEND_URL")

PRICE_IDS = {
    "pro": os.getenv("PRO_PRICE_ID"),
    "gigachad": os.getenv("GIGACHAD_PRICE_ID"),
}

if not all(PRICE_IDS.values()) or not all([STRIPE_API_KEY, STRIPE_WEBHOOK_SECRET, FRONTEND_URL]):
    print("!!! CRITICAL ERROR: Not all environment variables are set. Please check your .env file. !!!")

TIER_LOOKUP = {v: k for k, v in PRICE_IDS.items()}
stripe.api_key = STRIPE_API_KEY
# --- --- --- --- --- --- --- --- --- --- --- --- --- --- --- --- --- ---

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

@asynccontextmanager
async def lifespan(app: FastAPI):
    database.create_db_and_tables()
    with Session(database.engine) as session:
        # Check if questions exist before populating
        first_question = session.exec(select(models.Question)).first()
        if not first_question:
            logger.info("No questions found in DB. Populating from data/initial_questions.json...")
            try:
                with open("data/initial_questions.json", "r") as f:
                    questions_data = json.load(f)
                
                for q_data in questions_data:
                    question = models.Question(text=q_data["text"])
                    # The choices are automatically linked via the relationship
                    question.choices = [models.Choice(text=c_text) for c_text in q_data["choices"]]
                    session.add(question)
                
                session.commit()
                logger.info(f"SUCCESS: Database populated with {len(questions_data)} questions.")
            except FileNotFoundError:
                logger.error("!!! data/initial_questions.json not found. No questions will be loaded. !!!")
            except Exception as e:
                logger.error(f"!!! Failed to populate database from data/initial_questions.json: {e} !!!")

        # Update existing users with unique_id if they don't have one
        users_to_update = session.exec(select(models.User).where(models.User.unique_id == None)).all()
        if users_to_update:
            for user in users_to_update:
                user.unique_id = shortuuid.uuid()
            session.commit()
            logger.info(f"Updated {len(users_to_update)} users with new unique IDs.")
    yield

app = FastAPI(lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_URL, "http://localhost:5174"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def get_db():
    with Session(database.engine) as session:
        yield session

# --- User Auth & Profile Endpoints ---
@app.post("/register", response_model=schemas.UserRead)
def register_user(user: schemas.UserCreate, db: Session = Depends(get_db)):
    db_user = db.exec(select(models.User).where(models.User.email == user.email)).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Nah bruh, someone's already using that email.")
    hashed_password = security.get_password_hash(user.password)
    db_user = models.User(email=user.email, hashed_password=hashed_password, unique_id=shortuuid.uuid())
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user

@app.post("/login", response_model=schemas.Token)
def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.exec(select(models.User).where(models.User.email == form_data.username)).first()
    if not user or not security.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Incorrect email or password")
    access_token_expires = timedelta(minutes=security.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = security.create_access_token(data={"sub": user.email, "id": user.id}, expires_delta=access_token_expires)
    return {"access_token": access_token, "token_type": "bearer"}

@app.get("/users/me", response_model=schemas.UserRead)
def get_current_user_data(current_user: models.User = Depends(security.get_current_user)):
    return current_user

@app.get("/users/me/dashboard", response_model=schemas.DashboardData)
def get_dashboard_data(current_user: models.User = Depends(security.get_current_user), db: Session = Depends(get_db)):
    db_user = db.get(models.User, current_user.id)

    user_answers = db.exec(
        select(models.UserAnswer)
        .where(models.UserAnswer.user_id == db_user.id)
        .options(
            selectinload(models.UserAnswer.question),
            selectinload(models.UserAnswer.chosen_choice)
        )
    ).all()

    if not user_answers:
        average_price = 0
    else:
        total_money = sum(answer.money_to_switch for answer in user_answers)
        average_price = total_money / len(user_answers)

    answer_history = [
        schemas.AnswerHistoryRead(
            question_text=answer.question.text,
            chosen_choice_text=answer.chosen_choice.text,
            money_to_switch=answer.money_to_switch
        ) for answer in user_answers
    ]

    return schemas.DashboardData(
        email=db_user.email,
        average_switch_price=average_price,
        answers=answer_history,
        subscription_tier=db_user.subscription_tier
    )

@app.get("/users/me/profile", response_model=schemas.UserProfileRead)
def get_user_profile(current_user: models.User = Depends(security.get_current_user)):
    return current_user

# --- Dilemma Game Loop Endpoints ---
@app.get("/dilemma/next", response_model=schemas.QuestionRead)
def get_next_dilemma(current_user: models.User = Depends(security.get_current_user), db: Session = Depends(get_db)):
    answered_question_ids = db.exec(
        select(models.UserAnswer.question_id).where(models.UserAnswer.user_id == current_user.id)
    ).all()

    next_question = db.exec(
        select(models.Question)
        .where(models.Question.id.notin_(answered_question_ids))
        .order_by(models.Question.id)
        .options(selectinload(models.Question.choices))
    ).first()

    if not next_question:
        raise HTTPException(status_code=404, detail="You've answered all the questions, my dogg. Check back later.")

    return next_question

@app.post("/dilemma/answer", status_code=status.HTTP_201_CREATED)
def submit_answer(answer: schemas.UserAnswerCreate, current_user: models.User = Depends(security.get_current_user), db: Session = Depends(get_db)):
    # Check if user has already answered this question
    existing_answer = db.exec(
        select(models.UserAnswer)
        .where(models.UserAnswer.user_id == current_user.id, models.UserAnswer.question_id == answer.question_id)
    ).first()
    if existing_answer:
        raise HTTPException(status_code=400, detail="You've already answered this one, bruh.")

    db_answer = models.UserAnswer.from_orm(answer, update={'user_id': current_user.id})
    db.add(db_answer)
    db.commit()
    return {"message": "Answer locked in."}

@app.get("/dilemma/stats/{question_id}", response_model=schemas.StatData)
def get_dilemma_stats(question_id: int, current_user: models.User = Depends(security.get_current_user), db: Session = Depends(get_db)):
    question = db.get(models.Question, question_id)
    if not question:
        raise HTTPException(status_code=404, detail="Question not found.")

    all_answers = db.exec(select(models.UserAnswer).where(models.UserAnswer.question_id == question_id)).all()
    user_answer = db.exec(select(models.UserAnswer).where(models.UserAnswer.question_id == question_id, models.UserAnswer.user_id == current_user.id)).first()

    if not user_answer:
        raise HTTPException(status_code=404, detail="You haven't answered this question yet.")

    total_answers = len(all_answers)
    stats = {}
    for choice in question.choices:
        choice_count = sum(1 for answer in all_answers if answer.chosen_choice_id == choice.id)
        percentage = (choice_count / total_answers) * 100 if total_answers > 0 else 0
        stats[choice.id] = schemas.ChoiceStat(text=choice.text, percentage=percentage)

    if not all_answers:
        average_money = 0
    else:
        total_money = sum(answer.money_to_switch for answer in all_answers)
        average_money = total_money / len(all_answers)

    response = schemas.StatData(
        question_text=question.text,
        stats=stats,
        average_money_to_switch=average_money,
        user_answer=schemas.UserAnswerRead(
            chosen_choice_id=user_answer.chosen_choice_id,
            money_to_switch=user_answer.money_to_switch
        )
    )
    return response

# --- Stripe and Subscription Endpoints ---
@app.post("/create-checkout-session")
async def create_checkout_session(request: schemas.CreateCheckoutSessionRequest, current_user: models.User = Depends(security.get_current_user), db: Session = Depends(get_db)):
    if request.tier not in PRICE_IDS:
        raise HTTPException(status_code=400, detail="Invalid tier selected")
    db_user = db.get(models.User, current_user.id)
    if not db_user.stripe_customer_id:
        customer = stripe.Customer.create(email=db_user.email)
        db_user.stripe_customer_id = customer.id
        db.add(db_user)
        db.commit()
        db.refresh(db_user)
    try:
        checkout_session = stripe.checkout.Session.create(
            customer=db_user.stripe_customer_id,
            payment_method_types=['card'],
            line_items=[{'price': PRICE_IDS[request.tier], 'quantity': 1}],
            mode='subscription',
            success_url=f'{FRONTEND_URL}/dashboard?session_id={{CHECKOUT_SESSION_ID}}',
            cancel_url=f'{FRONTEND_URL}/pricing?status=cancelled',
        )
        return {"url": checkout_session.url}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/stripe-webhook")
async def stripe_webhook(request: Request, db: Session = Depends(get_db)):
    payload = await request.body()
    sig_header = request.headers.get('stripe-signature')
    logger.info("--- Webhook Received ---")
    try:
        event = stripe.Webhook.construct_event(payload, sig_header, STRIPE_WEBHOOK_SECRET)
        logger.info(f"Event type: {event['type']}")
    except ValueError:
        logger.error("Invalid webhook payload")
        raise HTTPException(status_code=400, detail="Invalid payload")
    except stripe.error.SignatureVerificationError:
        logger.error("Invalid webhook signature")
        raise HTTPException(status_code=400, detail="Invalid signature")
    
    data_object = event['data']['object']
    
    if event['type'] == 'checkout.session.completed':
        customer_id = data_object.get('customer')
        subscription_id = data_object.get('subscription')
        
        if not customer_id or not subscription_id:
            logger.error("Webhook checkout.session.completed is missing customer or subscription ID")
            return {"status": "missing IDs"}

        user = db.exec(select(models.User).where(models.User.stripe_customer_id == customer_id)).first()
        if not user:
            logger.warning(f"User not found for customer ID: {customer_id}")
            return {"status": "user not found"}
            
        logger.info(f"Processing checkout for user {user.email} (Customer ID: {customer_id})")
        subscription = stripe.Subscription.retrieve(subscription_id)
        price_id = subscription['items']['data'][0]['price']['id']
        tier = TIER_LOOKUP.get(price_id)
        
        if tier:
            user.subscription_tier = tier
            db.add(user)
            db.commit()
            db.refresh(user)
            logger.info(f"SUCCESS: User {user.email} subscription tier updated to {tier}.")
        else:
            logger.warning(f"Tier not found for Price ID: {price_id}")

    elif event['type'] == 'customer.subscription.deleted':
        customer_id = data_object.get('customer')
        user = db.exec(select(models.User).where(models.User.stripe_customer_id == customer_id)).first()
        if user:
            user.subscription_tier = 'free'
            db.add(user)
            db.commit()
            db.refresh(user)
            logger.info(f"SUCCESS: User {user.email} subscription deleted, downgraded to free.")

    return {"status": "success"}

@app.post("/create-customer-portal-session")
async def create_customer_portal_session(current_user: models.User = Depends(security.get_current_user)):
    if not current_user.stripe_customer_id:
        raise HTTPException(status_code=400, detail="User is not a Stripe customer")
    session = stripe.billing_portal.Session.create(
        customer=current_user.stripe_customer_id,
        return_url=f'{FRONTEND_URL}/dashboard',
    )
    return {"url": session.url}

# --- Crew Endpoints ---
@app.get("/crews", response_model=List[schemas.CrewRead])
def get_crews(current_user: models.User = Depends(security.get_current_user), db: Session = Depends(get_db)):
    crews = db.exec(
        select(models.Crew)
        .join(models.CrewMember)
        .where(models.CrewMember.user_id == current_user.id)
        .options(selectinload(models.Crew.members))
    ).all()
    return crews

@app.get("/crews/invites", response_model=List[schemas.CrewInviteRead])
def get_crew_invites(current_user: models.User = Depends(security.get_current_user), db: Session = Depends(get_db)):
    invites = db.exec(
        select(models.CrewInvite)
        .where(models.CrewInvite.invitee_id == current_user.id)
        .options(selectinload(models.CrewInvite.crew), selectinload(models.CrewInvite.inviter))
    ).all()
    
    response = [
        schemas.CrewInviteRead(
            id=invite.id,
            crew_id=invite.crew_id,
            crew_name=invite.crew.name,
            inviter_name=invite.inviter.email,
        )
        for invite in invites
    ]
    return response

@app.post("/crews", response_model=schemas.CrewRead)
def create_crew(crew: schemas.CreateCrewRequest, current_user: models.User = Depends(security.get_current_user), db: Session = Depends(get_db)):
    db_user = db.get(models.User, current_user.id)
    if db_user.subscription_tier == "free":
        raise HTTPException(status_code=403, detail="Free users cannot create crews.")
    
    owned_crews = db.exec(select(models.Crew).where(models.Crew.owner_id == current_user.id)).all()
    
    if db_user.subscription_tier == 'pro' and len(owned_crews) >= 1:
        raise HTTPException(status_code=403, detail="Pros can only create 1 crew.")
    if db_user.subscription_tier == 'gigachad' and len(owned_crews) >= 5:
        raise HTTPException(status_code=403, detail="Gigachads can only create 5 crews.")
        
    db_crew = models.Crew(name=crew.name, owner_id=current_user.id)
    db.add(db_crew)
    db.commit()
    db.refresh(db_crew)
    
    crew_member = models.CrewMember(user_id=current_user.id, crew_id=db_crew.id)
    db.add(crew_member)
    db.commit()
    
    return db_crew

@app.get("/crews/{crew_id}", response_model=schemas.CrewDetailRead)
def get_crew(crew_id: int, current_user: models.User = Depends(security.get_current_user), db: Session = Depends(get_db)):
    crew = db.exec(select(models.Crew).options(selectinload(models.Crew.members)).where(models.Crew.id == crew_id)).first()
    if not crew:
        raise HTTPException(status_code=404, detail="Crew not found")
    
    member_ids = [member.id for member in crew.members]
    if current_user.id not in member_ids and current_user.id != crew.owner_id:
        raise HTTPException(status_code=403, detail="Not a member of this crew")
        
    return crew

@app.post("/crews/{crew_id}/invite")
def invite_to_crew(crew_id: int, request: schemas.InviteToCrewRequest, current_user: models.User = Depends(security.get_current_user), db: Session = Depends(get_db)):
    crew = db.get(models.Crew, crew_id)
    if not crew:
        raise HTTPException(status_code=404, detail="Crew not found")
    if crew.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only the crew owner can invite users")
    
    homie = db.exec(select(models.User).where(models.User.unique_id == request.homie_unique_id)).first()
    if not homie:
        raise HTTPException(status_code=404, detail="Homie not found")
    
    # Check if user is already in the crew
    existing_member = db.exec(select(models.CrewMember).where(models.CrewMember.crew_id == crew_id, models.CrewMember.user_id == homie.id)).first()
    if existing_member:
        raise HTTPException(status_code=400, detail="User is already in the crew.")

    # Check if an invite has already been sent
    existing_invite = db.exec(select(models.CrewInvite).where(models.CrewInvite.crew_id == crew_id, models.CrewInvite.invitee_id == homie.id)).first()
    if existing_invite:
        raise HTTPException(status_code=400, detail="Invite has already been sent to this user.")

    invite = models.CrewInvite(crew_id=crew_id, inviter_id=current_user.id, invitee_id=homie.id)
    db.add(invite)
    db.commit()
    return {"message": "Invite sent"}

@app.get("/crews/{crew_id}/stats", response_model=schemas.CrewStatsRead)
def get_crew_stats(crew_id: int, current_user: models.User = Depends(security.get_current_user), db: Session = Depends(get_db)):
    crew = db.get(models.Crew, crew_id)
    if not crew:
        raise HTTPException(status_code=404, detail="Crew not found")

    member_ids = [member.id for member in crew.members]
    if current_user.id not in member_ids and current_user.id != crew.owner_id:
        raise HTTPException(status_code=403, detail="Not a member of this crew")
    
    answers = db.exec(select(models.UserAnswer).where(models.UserAnswer.user_id.in_(member_ids))).all()
    
    if not answers:
        return {"average_switch_price": 0}
        
    total_switch_price = sum(answer.money_to_switch for answer in answers)
    average_switch_price = total_switch_price / len(answers)
    
    return {"average_switch_price": average_switch_price}

@app.post("/crews/invites/accept/{invite_id}")
def accept_crew_invite(invite_id: int, current_user: models.User = Depends(security.get_current_user), db: Session = Depends(get_db)):
    invite = db.get(models.CrewInvite, invite_id)
    if not invite:
        raise HTTPException(status_code=404, detail="Invite not found")
    if invite.invitee_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not your invite")
    
    crew_member = models.CrewMember(user_id=current_user.id, crew_id=invite.crew_id)
    db.add(crew_member)
    db.delete(invite)
    db.commit()
    return {"message": "Invite accepted"}

@app.delete("/crews/{crew_id}/leave")
def leave_crew(crew_id: int, current_user: models.User = Depends(security.get_current_user), db: Session = Depends(get_db)):
    crew = db.get(models.Crew, crew_id)
    if not crew:
        raise HTTPException(status_code=404, detail="Crew not found")
    if crew.owner_id == current_user.id:
        raise HTTPException(status_code=400, detail="Owner cannot leave their own crew. You must delete it.")

    member_link = db.exec(select(models.CrewMember).where(models.CrewMember.crew_id == crew_id, models.CrewMember.user_id == current_user.id)).first()
    if not member_link:
        raise HTTPException(status_code=404, detail="You are not a member of this crew.")

    db.delete(member_link)
    db.commit()
    return {"message": "You have left the crew."}

@app.delete("/crews/{crew_id}/members/{member_id}")
def remove_crew_member(crew_id: int, member_id: int, current_user: models.User = Depends(security.get_current_user), db: Session = Depends(get_db)):
    crew = db.get(models.Crew, crew_id)
    if not crew:
        raise HTTPException(status_code=404, detail="Crew not found")
    if crew.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only the crew owner can remove members.")
    if member_id == current_user.id:
        raise HTTPException(status_code=400, detail="Owner cannot remove themselves.")

    member_link = db.exec(select(models.CrewMember).where(models.CrewMember.crew_id == crew_id, models.CrewMember.user_id == member_id)).first()
    if not member_link:
        raise HTTPException(status_code=404, detail="This user is not a member of the crew.")

    db.delete(member_link)
    db.commit()
    return {"message": "Crew member removed."}

# ... (All other endpoints are included here)
@app.get("/homies", response_model=schemas.HomieData)
def get_homies(current_user: models.User = Depends(security.get_current_user), db: Session = Depends(get_db)):
    pending_received_links = db.exec(select(models.HomieLink).where(models.HomieLink.homie_id == current_user.id, models.HomieLink.status == "pending")).all()
    pending_received_users = [db.get(models.User, link.user_id) for link in pending_received_links]
    pending_sent_links = db.exec(select(models.HomieLink).where(models.HomieLink.user_id == current_user.id, models.HomieLink.status == "pending")).all()
    pending_sent_users = [db.get(models.User, link.homie_id) for link in pending_sent_links]
    confirmed_homies = []
    accepted_links_sent = db.exec(select(models.HomieLink).where(models.HomieLink.user_id == current_user.id, models.HomieLink.status == "accepted")).all()
    for link in accepted_links_sent:
        confirmed_homies.append(db.get(models.User, link.homie_id))
    accepted_links_received = db.exec(select(models.HomieLink).where(models.HomieLink.homie_id == current_user.id, models.HomieLink.status == "accepted")).all()
    for link in accepted_links_received:
        confirmed_homies.append(db.get(models.User, link.user_id))
    return {"pending_received": pending_received_users, "pending_sent": pending_sent_users, "confirmed_homies": confirmed_homies}

@app.post("/homies")
def add_homie(request: schemas.AddHomieRequest, current_user: models.User = Depends(security.get_current_user), db: Session = Depends(get_db)):
    if request.unique_id == current_user.unique_id:
        raise HTTPException(status_code=400, detail="You can't add yourself, bruh.")

    homie_to_add = db.exec(select(models.User).where(models.User.unique_id == request.unique_id)).first()
    if not homie_to_add:
        raise HTTPException(status_code=404, detail="Homie with that ID not found.")

    # Check if a request already exists (either way)
    existing_link_1 = db.exec(select(models.HomieLink).where(models.HomieLink.user_id == current_user.id, models.HomieLink.homie_id == homie_to_add.id)).first()
    existing_link_2 = db.exec(select(models.HomieLink).where(models.HomieLink.user_id == homie_to_add.id, models.HomieLink.homie_id == current_user.id)).first()

    if existing_link_1 or existing_link_2:
        raise HTTPException(status_code=400, detail="A homie connection or request already exists.")

    new_homie_link = models.HomieLink(user_id=current_user.id, homie_id=homie_to_add.id, status="pending")
    db.add(new_homie_link)
    db.commit()

    return {"message": "Aight, request sent. They gotta accept to make it real."}

@app.post("/homies/accept/{requester_id}")
def accept_homie_request(requester_id: str, current_user: models.User = Depends(security.get_current_user), db: Session = Depends(get_db)):
    requester = db.exec(select(models.User).where(models.User.unique_id == requester_id)).first()
    if not requester:
        raise HTTPException(status_code=404, detail="Requesting user not found.")

    link = db.exec(select(models.HomieLink).where(models.HomieLink.user_id == requester.id, models.HomieLink.homie_id == current_user.id, models.HomieLink.status == "pending")).first()
    if not link:
        raise HTTPException(status_code=404, detail="No pending request from this user.")

    link.status = "accepted"
    db.add(link)
    db.commit()
    return {"message": "Homie request accepted! You're officially homies."}

@app.delete("/homies/{homie_unique_id}")
def remove_homie(homie_unique_id: str, current_user: models.User = Depends(security.get_current_user), db: Session = Depends(get_db)):
    homie_to_remove = db.exec(select(models.User).where(models.User.unique_id == homie_unique_id)).first()
    if not homie_to_remove:
        raise HTTPException(status_code=404, detail="Homie not found.")

    link1 = db.exec(select(models.HomieLink).where(models.HomieLink.user_id == current_user.id, models.HomieLink.homie_id == homie_to_remove.id, models.HomieLink.status == "accepted")).first()
    link2 = db.exec(select(models.HomieLink).where(models.HomieLink.user_id == homie_to_remove.id, models.HomieLink.homie_id == current_user.id, models.HomieLink.status == "accepted")).first()
    link_to_delete = link1 or link2
    if not link_to_delete:
        raise HTTPException(status_code=404, detail="You are not homies with this user.")

    db.delete(link_to_delete)
    db.commit()
    return {"message": "Homie removed."}

@app.delete("/homies/request/{other_user_id}")
def cancel_or_deny_homie_request(other_user_id: str, current_user: models.User = Depends(security.get_current_user), db: Session = Depends(get_db)):
    other_user = db.exec(select(models.User).where(models.User.unique_id == other_user_id)).first()
    if not other_user:
        raise HTTPException(status_code=404, detail="User not found.")

    link_to_deny = db.exec(select(models.HomieLink).where(models.HomieLink.user_id == other_user.id, models.HomieLink.homie_id == current_user.id, models.HomieLink.status == "pending")).first()
    link_to_cancel = db.exec(select(models.HomieLink).where(models.HomieLink.user_id == current_user.id, models.HomieLink.homie_id == other_user.id, models.HomieLink.status == "pending")).first()
    link_to_delete = link_to_deny or link_to_cancel
    if not link_to_delete:
        raise HTTPException(status_code=404, detail="No pending request found with this user.")

    db.delete(link_to_delete)
    db.commit()
    return {"message": "Request cancelled or denied."}
