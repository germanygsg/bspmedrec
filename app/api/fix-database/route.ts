import { NextRequest, NextResponse } from "next/server";
import { Pool } from "pg";

export async function POST(request: NextRequest) {
  try {
    // Verify this is an authorized request (you should add proper authentication)
    const authHeader = request.headers.get("authorization");
    if (authHeader !== `Bearer ${process.env.DATABASE_FIX_SECRET}`) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
    });

    const client = await pool.connect();

    try {
      // Check if column already exists
      const checkColumnQuery = `
        SELECT column_name
        FROM information_schema.columns
        WHERE table_name = 'appointment_treatments'
        AND column_name = 'price_at_time'
      `;

      const checkResult = await client.query(checkColumnQuery);

      if (checkResult.rows.length === 0) {
        // Column doesn't exist, add it
        const addColumnQuery = `
          ALTER TABLE appointment_treatments
          ADD COLUMN price_at_time DECIMAL(10,2) NOT NULL DEFAULT 0.00
        `;

        await client.query(addColumnQuery);

        await client.release();

        return NextResponse.json({
          success: true,
          message: "Successfully added price_at_time column to appointment_treatments table"
        });
      } else {
        await client.release();

        return NextResponse.json({
          success: true,
          message: "price_at_time column already exists in appointment_treatments table"
        });
      }
    } catch (error) {
      await client.release();
      throw error;
    }
  } catch (error) {
    console.error("Database fix error:", error);
    return NextResponse.json(
      {
        error: "Failed to fix database schema",
        details: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
}