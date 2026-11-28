
# from threading import Lock
# from uuid import uuid4

# import uvicorn
# from fastapi import BackgroundTasks, FastAPI, HTTPException
# from pydantic import BaseModel, Field

# from discovery.runner import run_discovery
# from storage.neon_store import NeonStore

# app = FastAPI(title="Gudpals Discovery API")

# jobs = {}
# jobs_lock = Lock()
# active_job_id = None
# cleanup_requested = False


# class DiscoveryRequest(BaseModel):
#     limit: int = Field(default=10, ge=1, le=20)
#     target_age: int = Field(default=50, ge=18, le=100)
#     location: str = Field(default="Delhi NCR")
#     source_mode: str = Field(default="all")
#     official_source: str = Field(default="all")
#     third_party_source: str = Field(default="all")
#     search_query: str = Field(default="")


# def run_discovery_job(job_id: str, limit: int, target_age: int, location: str, source_mode: str, official_source: str, third_party_source: str,search_query: str,):
#     global active_job_id, cleanup_requested

#     try:
#         _, stats = run_discovery(
#             max_events=limit,
#             save_to_neon=True,
#             target_age=target_age,
#             location=location,
#             source_mode=source_mode,
#             official_source=official_source,
#             third_party_source=third_party_source,
#             search_query=search_query,
#         )

#         with jobs_lock:
#             jobs[job_id].update({
#                 "status": "completed",
#                 "stats": stats,
#             })

#     except Exception as error:
#         with jobs_lock:
#             jobs[job_id].update({
#                 "status": "failed",
#                 "error": str(error),
#             })

#     finally:
#         with jobs_lock:
#             active_job_id = None
#             should_cleanup = cleanup_requested
#             cleanup_requested = False
#         if should_cleanup:
#             try:
#                 NeonStore().cleanup_temporary_discoveries()
#             except Exception as cleanup_error:
#                 print(f"Temporary discovery cleanup failed: {cleanup_error}")


# @app.post("/discoveries/run", status_code=202)
# def start_discovery(
#     request: DiscoveryRequest,
#     background_tasks: BackgroundTasks,
# ):
#     global active_job_id, cleanup_requested

#     with jobs_lock:
#         if active_job_id is not None:
#             raise HTTPException(
#                 status_code=409,
#                 detail="A discovery job is already running.",
#             )

#         cleanup_requested = False
#         job_id = str(uuid4())

#         jobs[job_id] = {
#             "status": "running",
#             "stats": None,
#             "error": None,
#         }

#         active_job_id = job_id

#     background_tasks.add_task(
#         run_discovery_job,
#         job_id,
#         request.limit,
#         request.target_age,
#         request.location,
#         request.source_mode,
#         request.official_source,
#         request.third_party_source,
#         request.search_query,
#     )

#     return {
#         "job_id": job_id,
#         "status": "running",
#         "message": "Discovery started successfully.",
#     }


# @app.get("/discoveries/status/{job_id}")
# def get_discovery_status(job_id: str):
#     with jobs_lock:
#         job = jobs.get(job_id)

#         if job is None:
#             raise HTTPException(
#                 status_code=404,
#                 detail="Discovery job not found.",
#             )

#         return {
#             "job_id": job_id,
#             **job,
#         }


# @app.post("/discoveries/cleanup")
# def cleanup_discoveries():
#     global cleanup_requested
#     with jobs_lock:
#         if active_job_id is not None:
#             cleanup_requested = True
#             return {"status": "scheduled", "message": "Cleanup will run after the active discovery job finishes."}
#     try:
#         deleted = NeonStore().cleanup_temporary_discoveries()
#         return {"status": "completed", "deleted_discoveries": deleted, "message": "Temporary discoveries removed; published events retained."}
#     except Exception as error:
#         raise HTTPException(status_code=500, detail=f"Discovery cleanup failed: {error}")


# if __name__ == "__main__":
#     uvicorn.run(
#         "api:app",
#         host="127.0.0.1",
#         port=8000,
#         reload=False,
#     )

import uvicorn
from fastapi import BackgroundTasks, FastAPI, HTTPException
from pydantic import BaseModel, Field

from discovery.runner import run_discovery
from storage.neon_store import NeonStore

app = FastAPI(title="Gudpals Discovery API")


class DiscoveryRequest(BaseModel):
    limit: int = Field(default=10, ge=1, le=20)
    target_age: int = Field(default=50, ge=18, le=100)
    location: str = Field(default="Delhi NCR")
    source_mode: str = Field(default="all")
    official_source: str = Field(default="all")
    third_party_source: str = Field(default="all")
    search_query: str = Field(default="")


def run_discovery_job(
    session_id,
    limit,
    target_age,
    location,
    source_mode,
    official_source,
    third_party_source,
    search_query,
):
    try:
        _, stats = run_discovery(
            max_events=limit,
            save_to_neon=True,
            target_age=target_age,
            location=location,
            source_mode=source_mode,
            official_source=official_source,
            third_party_source=third_party_source,
            search_query=search_query,
            session_id=session_id,
        )

        NeonStore().complete_discovery_session(
            session_id,
            stats,
        )

    except Exception as error:
        try:
            NeonStore().fail_discovery_session(
                session_id,
                error,
            )
        except Exception as session_error:
            print(f"Failed to update discovery session: {session_error}")

        print(f"Discovery job failed: {error}")


@app.post("/discoveries/run", status_code=202)
def start_discovery(
    request: DiscoveryRequest,
    background_tasks: BackgroundTasks,
):
    try:
        neon = NeonStore()

        session_id = neon.start_discovery_session(
            request.target_age,
            request.location,
            request.limit,
        )

        background_tasks.add_task(
            run_discovery_job,
            session_id,
            request.limit,
            request.target_age,
            request.location,
            request.source_mode,
            request.official_source,
            request.third_party_source,
            request.search_query,
        )

        return {
            "job_id": str(session_id),
            "status": "running",
            "message": "Discovery started successfully.",
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Could not start discovery: {error}",
        )


@app.get("/discoveries/status/{job_id}")
def get_discovery_status(job_id: str):
    try:
        neon = NeonStore()

        with neon._connect() as connection:
            with connection.cursor() as cursor:
                cursor.execute(
                    """
                    SELECT
                        id,
                        status,
                        stats,
                        error_message,
                        completed_at
                    FROM discovery_sessions
                    WHERE id = %s
                    LIMIT 1
                    """,
                    (job_id,),
                )

                session = cursor.fetchone()

        if session is None:
            raise HTTPException(
                status_code=404,
                detail="Discovery job not found.",
            )

        return {
            "job_id": str(session["id"]),
            "status": session["status"],
            "stats": session["stats"],
            "error": session["error_message"],
            "completed_at": session["completed_at"],
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Could not read discovery status: {error}",
        )


@app.post("/discoveries/cleanup")
def cleanup_discoveries():
    try:
        deleted = NeonStore().cleanup_temporary_discoveries()

        return {
            "status": "completed",
            "deleted_discoveries": deleted,
            "message": "Temporary discoveries removed; published events retained.",
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Discovery cleanup failed: {error}",
        )


if __name__ == "__main__":
    uvicorn.run(
        "api:app",
        host="127.0.0.1",
        port=8000,
        reload=False,
    )