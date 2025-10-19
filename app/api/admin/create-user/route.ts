import { NextRequest, NextResponse } from "next/server";
import { Pool } from "pg";
import crypto from "crypto";

export async function POST(request: NextRequest) {
  try {
    // Simple admin key check (you should make this more secure)
    const adminKey = request.headers.get("x-admin-key");
    if (adminKey !== "create-user-2024") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { email, password, name } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    // Get database connection

    const pool = new Pool({
      connectionString: process.env.DATABASE_URL
    });

    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      // Check if user exists
      const existingUser = await client.query(
        'SELECT id FROM "user" WHERE email = $1',
        [email]
      );

      if (existingUser.rows.length > 0) {
        return NextResponse.json(
          { error: "User with this email already exists" },
          { status: 400 }
        );
      }

      // Generate Better Auth compatible password hash
      const salt = crypto.randomBytes(16).toString('hex');
      const hash = crypto.createHash('sha256').update(password + salt).digest('hex');
      const hashedPassword = `$sha256$${salt}$${hash}`;

      const userId = crypto.randomUUID();

      // Insert user
      await client.query(`
        INSERT INTO "user" (id, name, email, email_verified, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, $6)
      `, [userId, name || email.split('@')[0], email, true, new Date(), new Date()]);

      // Insert account
      await client.query(`
        INSERT INTO account (id, account_id, provider_id, user_id, password, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
      `, [crypto.randomUUID(), userId, 'credential', userId, hashedPassword, new Date(), new Date()]);

      await client.query('COMMIT');

      return NextResponse.json({
        success: true,
        message: "User created successfully",
        user: { id: userId, email, name: name || email.split('@')[0] }
      });

    } finally {
      client.release();
      await pool.end();
    }

  } catch (error) {
    console.error("Error creating user:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}