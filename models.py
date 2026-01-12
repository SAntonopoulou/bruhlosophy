from typing import Optional, List
from sqlmodel import Field, SQLModel, Relationship

class HomieLink(SQLModel, table=True):
    user_id: Optional[int] = Field(default=None, foreign_key="user.id", primary_key=True)
    homie_id: Optional[int] = Field(default=None, foreign_key="user.id", primary_key=True)
    status: str = Field(default="pending")

class CrewMember(SQLModel, table=True):
    user_id: Optional[int] = Field(default=None, foreign_key="user.id", primary_key=True)
    crew_id: Optional[int] = Field(default=None, foreign_key="crew.id", primary_key=True)

class Crew(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str
    owner_id: int = Field(foreign_key="user.id")
    owner: "User" = Relationship(back_populates="owned_crews")
    members: List["User"] = Relationship(back_populates="crews", link_model=CrewMember)

class CrewInvite(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    crew_id: int = Field(foreign_key="crew.id")
    inviter_id: int = Field(foreign_key="user.id")
    invitee_id: int = Field(foreign_key="user.id")
    # These relationships are CRITICAL for the API to work
    crew: "Crew" = Relationship()
    inviter: "User" = Relationship(sa_relationship_kwargs={"foreign_keys": "[CrewInvite.inviter_id]"})
    invitee: "User" = Relationship(sa_relationship_kwargs={"foreign_keys": "[CrewInvite.invitee_id]"})

class User(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    unique_id: str = Field(unique=True, index=True)
    email: str = Field(unique=True, index=True)
    hashed_password: str
    # Correctly adding subscription fields to the database model
    subscription_tier: str = Field(default="free")
    stripe_customer_id: Optional[str] = Field(default=None, unique=True)
    
    answers: List["UserAnswer"] = Relationship(back_populates="user")
    
    sent_homie_requests: List["HomieLink"] = Relationship(
        sa_relationship_kwargs={"primaryjoin": "User.id==HomieLink.user_id", "cascade": "all, delete-orphan"}
    )
    received_homie_requests: List["HomieLink"] = Relationship(
        sa_relationship_kwargs={"primaryjoin": "User.id==HomieLink.homie_id", "cascade": "all, delete-orphan"}
    )
    
    owned_crews: List["Crew"] = Relationship(back_populates="owner")
    crews: List["Crew"] = Relationship(back_populates="members", link_model=CrewMember)

class Question(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    text: str
    choices: List["Choice"] = Relationship(back_populates="question")
    answers: List["UserAnswer"] = Relationship(back_populates="question")

class Choice(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    text: str
    question_id: int = Field(foreign_key="question.id")
    question: "Question" = Relationship(back_populates="choices")
    answers: List["UserAnswer"] = Relationship(back_populates="chosen_choice")

class UserAnswer(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id")
    question_id: int = Field(foreign_key="question.id")
    chosen_choice_id: int = Field(foreign_key="choice.id")
    money_to_switch: int
    user: "User" = Relationship(back_populates="answers")
    question: "Question" = Relationship(back_populates="answers")
    chosen_choice: "Choice" = Relationship(back_populates="answers")
