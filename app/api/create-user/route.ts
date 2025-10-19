import { NextRequest, NextResponse } from "next/server";
import { createAdminUser } from "@/app/actions/users";

export async function POST(request: NextRequest) {
  try {
    const { email, password, name } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    // Only allow this in development or with a special key
    const secretKey = request.headers.get("x-admin-secret");
    if (process.env.NODE_ENV === "production" && secretKey !== process.env.ADMIN_SECRET) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const result = await createAdminUser(email, password, name);

    if (result.success) {
      return NextResponse.json({
        message: "User created successfully",
        user: result.user,
      });
    } else {
      return NextResponse.json(
        { error: result.error },
        { status: 400 }
      );
    }
  } catch (error) {
    console.error("Error in create-user API:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}