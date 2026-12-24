import asyncio
from dotenv import load_dotenv
load_dotenv()
import cognee

async def main():
    await cognee.serve()
    r = await cognee.remember(
        "The student forgot the carry digit in Add Two Numbers.",
        dataset_name="hintwise_test",
    )
    print("REMEMBER OK:", r)
    out = await cognee.recall(
        "What mistake did the student make?",
        datasets=["hintwise_test"],
    )
    print("RECALL OK:", out)

asyncio.run(main())