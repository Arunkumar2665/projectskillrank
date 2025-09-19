from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import sqlite3
import os
import openai
from typing import List, Any

app = FastAPI()

DATABASE_PATH = os.getenv("DATABASE_PATH", "./business.db")
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
openai.api_key = OPENAI_API_KEY

class NLQuery(BaseModel):
    question: str

class SQLQuery(BaseModel):
    query: str

@app.post("/nl_to_sql")
def nl_to_sql(nl_query: NLQuery):
    prompt = f"Translate this business question to SQL: {nl_query.question}"
    try:
        response = openai.Completion.create(
            engine="text-davinci-003",
            prompt=prompt,
            max_tokens=100,
            temperature=0
        )
        sql = response.choices[0].text.strip()
        return {"sql": sql}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/run_query")
def run_query(sql_query: SQLQuery):
    try:
        conn = sqlite3.connect(DATABASE_PATH)
        cursor = conn.cursor()
        cursor.execute(sql_query.query)
        columns = [desc[0] for desc in cursor.description]
        rows = cursor.fetchall()
        conn.close()
        return {"columns": columns, "rows": rows}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.get("/kpis")
def get_kpis():
    try:
        conn = sqlite3.connect(DATABASE_PATH)
        cursor = conn.cursor()
        cursor.execute("SELECT SUM(revenue) FROM sales")
        revenue = cursor.fetchone()[0] or 0
        cursor.execute("SELECT COUNT(*) FROM orders")
        orders = cursor.fetchone()[0] or 0
        cursor.execute("SELECT COUNT(*) FROM customers")
        customers = cursor.fetchone()[0] or 0
        conn.close()
        return {"revenue": revenue, "orders": orders, "customers": customers}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/charts")
def get_charts():
    try:
        conn = sqlite3.connect(DATABASE_PATH)
        cursor = conn.cursor()
        cursor.execute("""
            SELECT strftime('%Y-%m', sales_date) as month, SUM(revenue) as total_revenue
            FROM sales
            GROUP BY month
            ORDER BY month
        """)
        sales_trend = cursor.fetchall()
        cursor.execute("""
            SELECT p.name, SUM(s.revenue) as total_revenue
            FROM sales s
            JOIN orders o ON s.order_id = o.id
            JOIN products p ON o.product_id = p.id
            GROUP BY p.id
            ORDER BY total_revenue DESC
            LIMIT 5
        """)
        top_products = cursor.fetchall()
        conn.close()
        return {
            "sales_trend": [{"month": m, "revenue": r} for m, r in sales_trend],
            "top_products": [{"product": p, "revenue": r} for p, r in top_products]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
