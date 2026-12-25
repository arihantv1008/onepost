import random
import time
import uuid
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from app.models.post import Post, PostTarget

def execute_publish(post: Post, db: Session) -> Post:
    post.status = "publishing"
    db.commit()

    all_succeeded = True
    any_succeeded = False

    for target in post.targets:
        if target.status == "published":
            any_succeeded = True
            continue

        target.status = "publishing"
        db.commit()

        # Simulate platform API network latency
        time.sleep(0.5)

        # 90% success rate simulation (handles error recovery demonstration)
        success = random.random() < 0.9

        if success:
            target.status = "published"
            target.platform_post_id = f"{target.platform}_{uuid.uuid4().hex[:12]}"
            target.published_at = datetime.now(timezone.utc)
            target.error_message = None
            any_succeeded = True
        else:
            target.status = "failed"
            target.error_message = f"Simulated API rate-limit or token rejection on {target.platform}"
            all_succeeded = False

        db.commit()

    if all_succeeded:
        post.status = "published"
    elif any_succeeded:
        post.status = "partially_published"
    else:
        post.status = "failed"

    db.commit()
    db.refresh(post)
    return post
