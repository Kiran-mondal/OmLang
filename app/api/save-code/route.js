import { NextResponse } from 'next/server';
import sql from '../../../lib/db'; // Your Neon DB connection
import { runOmLang } from '../../../lib/omlang/Engine'; 

export async function POST(request) {
  try {
    // Extract the data sent from the frontend
    const { title, code } = await request.json();

    // Sentinel Security: Input Validation - Check types and lengths
    if (!code || typeof code !== 'string') {
      return NextResponse.json({ error: "Code must be a valid string and cannot be empty" }, { status: 400 }); //
    }

    // Sentinel Security: Add a maximum length limit to prevent DoS via huge payload
    if (code.length > 50000) {
      return NextResponse.json({ error: "Code snippet is too large. Maximum size is 50000 characters." }, { status: 413 }); //
    }

    let safeTitle = title || 'Untitled snippet'; //
    if (typeof safeTitle !== 'string') {
       safeTitle = 'Untitled snippet'; //
    } else if (safeTitle.length > 255) {
       // Sentinel Security: Prevent database overflow on VARCHAR(255)
       safeTitle = safeTitle.substring(0, 255); //
    }

    // 1. Run the code through the updated OmLang Engine
    const executionResult = runOmLang(code);

    // 2. Insert the code snippet into the Neon Database.
    // The table can be missing on a fresh database, so create it and try
    // once more rather than failing the save.
    const insert = () => sql`
      INSERT INTO code_snippets (title, code)
      VALUES (${safeTitle}, ${code})
      RETURNING id, title, created_at;
    `;

    let result;
    try {
      result = await insert();
    } catch (error) {
      if (error?.code !== '42P01') throw error;   // not "table does not exist"
      await sql`
        CREATE TABLE IF NOT EXISTS code_snippets (
          id SERIAL PRIMARY KEY,
          title VARCHAR(255) NOT NULL,
          code TEXT NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `;
      result = await insert();
    }

    // 3. Return structured payload for the frontend
    if (!executionResult.success) {
      return NextResponse.json({ 
        status: 'error', 
        output: executionResult.error, 
        data: result[0] 
      }, { status: 400 });
    }

    return NextResponse.json({ 
      status: 'success', 
      output: executionResult.result, 
      data: result[0] 
    }, { status: 200 });

  } catch (error) {
    console.error("Database Error:", error);
    return NextResponse.json(
      { error: "Failed to save code to the database." },
      { status: 500 }
    );
  }
}
