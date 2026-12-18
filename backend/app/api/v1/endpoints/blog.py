"""Only reviewed text is public. Never expose an account or workspace identifier."""
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.db.accounts import blog_submissions
from app.db.session import get_db

router = APIRouter(prefix="/blog")
posts = blog_submissions.c
approved = posts.status == "published"


@router.get("", openapi_extra={"x-authorization": "Public; published submissions only"})
def published_posts(page: int = Query(1, ge=1, le=1000000), db: Session = Depends(get_db)):
    size = 3
    total = db.scalar(select(func.count(posts.submission_id)).where(approved))
    pages = max(1, (total + size - 1) // size)
    current = min(page, pages)
    rows = db.execute(
        select(posts.submission_id, posts.title, func.substr(posts.body, 1, 240).label("excerpt"))
        .where(approved).order_by(posts.submitted_at.desc(), posts.submission_id)
        .offset((current - 1) * size).limit(size)
    ).mappings().all()
    return {"entries": rows, "current": current, "pages": pages}


@router.get("/{submission_id}", openapi_extra={"x-authorization": "Public; published submissions only"})
def published_post(submission_id: UUID, db: Session = Depends(get_db)):
    post = db.execute(select(posts.title, posts.body)
                      .where(approved, posts.submission_id == str(submission_id))).mappings().one_or_none()
    if post is None:
        raise HTTPException(404, "Article unavailable.")
    return post
