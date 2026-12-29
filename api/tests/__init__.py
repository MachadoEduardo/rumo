import os

# Set before any app module is imported, so the cached settings already see them.
os.environ["APP_ENV"] = "test"
os.environ["LLM_MODE"] = "replay"
os.environ["DEMO_MODE"] = "false"
