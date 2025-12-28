"""API v1 endpoints."""
from fastapi import APIRouter

from .auth import router as auth_router
from .stories import router as stories_router
from .chat import router as chat_router
from .madlibs import router as madlibs_router
from .sessions import router as sessions_router
from .transcribe import router as transcribe_router
from .videos import router as videos_router
from .webhooks import router as webhooks_router
from .submissions import router as submissions_router
from .feedback import router as feedback_router
from .storybooks import router as storybooks_router
from .notifications import router as notifications_router
from .groups import router as groups_router
from .invitations import router as invitations_router

api_router = APIRouter()

# Include all endpoint routers
api_router.include_router(auth_router)
api_router.include_router(stories_router)
api_router.include_router(chat_router)
api_router.include_router(madlibs_router)
api_router.include_router(sessions_router)
api_router.include_router(transcribe_router)
api_router.include_router(videos_router)
api_router.include_router(webhooks_router)
api_router.include_router(submissions_router)
api_router.include_router(feedback_router)
api_router.include_router(storybooks_router)
api_router.include_router(notifications_router)
api_router.include_router(groups_router)
api_router.include_router(invitations_router)
