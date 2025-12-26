"""Celery application configuration for background tasks."""
from celery import Celery
from celery.schedules import crontab

from ..config import settings

# Create Celery app instance
celery_app = Celery(
    "uncle_mad_libs",
    broker=settings.CELERY_BROKER_URL,
    backend=settings.CELERY_RESULT_BACKEND,
)

# Celery configuration
celery_app.conf.update(
    # Task settings
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    # Task execution settings
    task_track_started=True,
    task_time_limit=30 * 60,  # 30 minutes hard limit
    task_soft_time_limit=25 * 60,  # 25 minutes soft limit
    task_acks_late=True,  # Acknowledge tasks after completion
    task_reject_on_worker_lost=True,
    # Result backend settings
    result_expires=3600,  # Results expire after 1 hour
    result_persistent=True,
    # Worker settings
    worker_prefetch_multiplier=4,  # Prefetch 4 tasks per worker
    worker_max_tasks_per_child=1000,  # Restart worker after 1000 tasks
    # Retry settings
    task_default_retry_delay=60,  # Retry after 60 seconds
    task_max_retries=3,
    # Task routes (can be expanded later)
    task_routes={
        "uncle_mad_libs.workers.video.*": {"queue": "video"},
        "uncle_mad_libs.workers.audio.*": {"queue": "audio"},
        "uncle_mad_libs.workers.story.*": {"queue": "story"},
        "uncle_mad_libs.workers.moderation.*": {"queue": "moderation"},
    },
    # Beat schedule for periodic tasks
    beat_schedule={
        # Example: Cleanup old sessions every day at 2 AM
        "cleanup-old-sessions": {
            "task": "uncle_mad_libs.workers.tasks.cleanup_old_sessions",
            "schedule": crontab(hour=2, minute=0),
        },
        # Example: Cleanup expired videos every week
        "cleanup-expired-videos": {
            "task": "uncle_mad_libs.workers.tasks.cleanup_expired_videos",
            "schedule": crontab(day_of_week=0, hour=3, minute=0),
        },
    },
)

# Auto-discover tasks from all registered apps
# Tasks should be in <app>/tasks.py files
celery_app.autodiscover_tasks(
    [
        "backend.src.workers",
    ]
)


@celery_app.task(bind=True, ignore_result=True)
def debug_task(self):
    """Debug task to test Celery setup."""
    print(f"Request: {self.request!r}")
