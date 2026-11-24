import os
from dotenv import load_dotenv
from apify_client import ApifyClient

load_dotenv()

api_token = os.getenv("APIFY_API_TOKEN")

if not api_token:
    raise RuntimeError("APIFY_API_TOKEN is missing from .env")

client = ApifyClient(api_token)

try:
    result = client.user().get()
    print("Apify connection successful.")
    print("Account details retrieved:", bool(result))

except Exception as error:
    print("Apify test failed:", type(error).__name__)
    print("Details:", str(error)[:300])
