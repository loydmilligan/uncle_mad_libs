"""Background workers for Uncle Mad Libs."""
from .celery_app import celery_app

__all__ = ["celery_app"]
