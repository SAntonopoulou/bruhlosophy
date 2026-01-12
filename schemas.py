from pydantic import BaseModel
from typing import Optional, List

class UserCreate(BaseModel):
    email: str
    password: str

class UserRead(BaseModel):
    id: int
    email: str

class TokenData(BaseModel):
    email: Optional[str] = None

class Token(BaseModel):
    access_token: str
    token_type: str

class ChoiceRead(BaseModel):
    id: int
    text: str

class QuestionRead(BaseModel):
    id: int
    text: str
    choices: List[ChoiceRead]

class UserAnswerCreate(BaseModel):
    question_id: int
    chosen_choice_id: int
    money_to_switch: int

class AnswerHistoryRead(BaseModel):
    question_text: str
    chosen_choice_text: str
    money_to_switch: int

class DashboardData(BaseModel):
    email: str
    average_switch_price: float
    answers: List[AnswerHistoryRead]
    subscription_tier: str

class UserProfileRead(BaseModel):
    email: str
    unique_id: str

class HomieRead(BaseModel):
    email: str
    unique_id: str

class AddHomieRequest(BaseModel):
    unique_id: str

class HomieData(BaseModel):
    pending_received: List[HomieRead]
    pending_sent: List[HomieRead]
    confirmed_homies: List[HomieRead]

class CreateCheckoutSessionRequest(BaseModel):
    tier: str

class CreateCrewRequest(BaseModel):
    name: str

class CrewRead(BaseModel):
    id: int
    name: str
    owner_id: int

class CrewMemberRead(BaseModel):
    id: int
    email: str
    unique_id: str

class CrewDetailRead(BaseModel):
    id: int
    name: str
    owner_id: int
    members: List[CrewMemberRead]

class InviteToCrewRequest(BaseModel):
    homie_unique_id: str

class CrewInviteRead(BaseModel):
    id: int
    crew_id: int
    crew_name: str
    inviter_name: str

class CrewStatsRead(BaseModel):
    average_switch_price: float

class UserAnswerRead(BaseModel):
    chosen_choice_id: int
    money_to_switch: int

class ChoiceStat(BaseModel):
    text: str
    percentage: float

class StatData(BaseModel):
    question_text: str
    stats: dict[int, ChoiceStat]
    average_money_to_switch: float
    user_answer: UserAnswerRead
