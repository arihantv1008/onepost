import threading
import time
from datetime import datetime, timezone
from app.db.database import SessionLocal
from app.models.post import Post
from app.services.publisher import execute_publish

def check_and_publish_scheduled_posts():
    while True:
        db = SessionLocal()
        try:
            now = datetime.now(timezone.utc)
            due_posts = (
                db.query(Post)
                .filter(Post.status == "scheduled", Post.scheduled_at <= now)
                .all()
            )
            for post in due_posts:
                print(f"[Scheduler] Auto-publishing scheduled post: {post.id} ({post.title})")
                execute_publish(post, db)
        except Exception as e:
            print(f"[Scheduler Error] {e}")
        finally:
            db.close()

        time.sleep(15)

def start_scheduler():
    thread = threading.Thread(target=check_and_publish_scheduled_posts, daemon=True)
    thread.start()
    print("[Scheduler] Background publishing worker started (polling every 15s).")
