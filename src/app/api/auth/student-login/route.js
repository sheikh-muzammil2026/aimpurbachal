import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getExpressBaseUrl } from "@/lib/expressApi";

export const dynamic = "force-dynamic";

function bnToEnDigits(val = "") {
  return String(val || "").replace(/[০-৯]/g, (d) =>
    String("০১২৩৪৫৬৭৮৯".indexOf(d)),
  );
}

/**
 * POST /api/auth/student-login
 * Allows students & parents to sign in directly using their Student ID + Password,
 * resolving the linked Better Auth credential account server-side and issuing
 * a standard signed Better Auth session cookie.
 */
export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const rawIdentifier = String(
      body?.identifier || body?.studentId || body?.email || "",
    ).trim();
    const password = String(body?.password || "");

    if (!rawIdentifier || !password) {
      return NextResponse.json(
        {
          success: false,
          message: "শিক্ষার্থী আইডি (বা ইমেইল) এবং পাসওয়ার্ড প্রদান করুন।",
        },
        { status: 400 },
      );
    }

    let resolvedEmail = rawIdentifier;
    let resolvedStudentMeta = null;
    let effectivePassword = password;

    // যদি '@' না থাকে তবে এটি Student ID হিসেবে গণ্য করে ব্যাকএন্ড থেকে লিংকড অ্যাকাউন্ট রিজলভ করা
    if (!rawIdentifier.includes("@")) {
      const cleanStudentId = bnToEnDigits(rawIdentifier);
      const expressUrl = `${getExpressBaseUrl()}/api/auth/resolve-student-account`;

      const resolveRes = await fetch(expressUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          studentId: cleanStudentId,
          password,
        }),
        cache: "no-store",
      });

      const resolveData = await resolveRes.json().catch(() => ({}));
      if (!resolveRes.ok || !resolveData?.success || !resolveData?.email) {
        return NextResponse.json(
          {
            success: false,
            message:
              resolveData?.message ||
              "ভুল শিক্ষার্থী আইডি বা পাসওয়ার্ড। আবার চেষ্টা করুন।",
          },
          { status: resolveRes.status === 403 ? 403 : 401 },
        );
      }

      resolvedEmail = resolveData.email;
      resolvedStudentMeta = {
        studentId: resolveData.studentId || cleanStudentId,
        studentMongoId: resolveData.studentMongoId || "",
        mustChangePassword: Boolean(resolveData.mustChangePassword),
      };

      // বাংলা ডিজিটে ডিফল্ট Student ID পাসওয়ার্ড টাইপ করলে ইংরেজি ক্যানোনিকাল আইডিতে রূপান্তর
      const canonicalDefault = String(
        resolveData.canonicalDefaultPassword || resolveData.studentId || "",
      ).trim();
      if (
        canonicalDefault &&
        bnToEnDigits(password.trim()) === canonicalDefault
      ) {
        effectivePassword = canonicalDefault;
      }
    }

    // Better Auth সার্ভার API দিয়ে পাসওয়ার্ড যাচাই ও সেশন কুকি ইস্যু
    const authRes = await auth.api.signInEmail({
      body: {
        email: resolvedEmail,
        password: effectivePassword,
      },
      headers: request.headers,
      asResponse: true,
    });

    const authJson = await authRes.json().catch(() => ({}));

    if (!authRes.ok) {
      return NextResponse.json(
        {
          success: false,
          message:
            authJson?.message ||
            "ভুল শিক্ষার্থী আইডি বা পাসওয়ার্ড। আবার চেষ্টা করুন।",
        },
        { status: authRes.status || 401 },
      );
    }

    const response = NextResponse.json(
      {
        success: true,
        user: {
          ...(authJson?.user || {}),
          ...(resolvedStudentMeta || {}),
        },
      },
      { status: 200 },
    );

    // Better Auth এর সকল Set-Cookie হেডার ব্রাউজারে ফরওয়ার্ড করা
    const setCookies =
      typeof authRes.headers.getSetCookie === "function"
        ? authRes.headers.getSetCookie()
        : authRes.headers.get("set-cookie")
          ? [authRes.headers.get("set-cookie")]
          : [];

    for (const cookie of setCookies) {
      if (cookie) {
        response.headers.append("Set-Cookie", cookie);
      }
    }

    return response;
  } catch (error) {
    console.error("Student ID login error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "লগইন প্রক্রিয়ায় অপ্রত্যাশিত সমস্যা হয়েছে।",
      },
      { status: 500 },
    );
  }
}
