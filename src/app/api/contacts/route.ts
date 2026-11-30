import { NextRequest, NextResponse } from 'next/server';

export interface ResolvedContact {
  name: string;
  phone: string;
  email?: string;
  photoUrl?: string;
}

export async function POST(req: NextRequest) {
  try {
    const { accessToken, queryName } = await req.json();

    if (!accessToken) {
      return NextResponse.json({
        contacts: [],
        matched: null,
        message: 'No Google access token provided. Please connect your Google account.',
      });
    }

    // Call Google People API to read user's connections
    const res = await fetch(
      'https://people.googleapis.com/v1/people/me/connections?personFields=names,phoneNumbers,photos,emailAddresses&pageSize=300',
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: 'application/json',
        },
      }
    );

    if (!res.ok) {
      const err = await res.text();
      return NextResponse.json({ contacts: [], matched: null, error: err }, { status: res.status });
    }

    const data = await res.json();
    const connections = data.connections || [];

    const contacts: ResolvedContact[] = [];

    for (const person of connections) {
      const name = person.names?.[0]?.displayName || '';
      const phone = person.phoneNumbers?.[0]?.value || '';
      const email = person.emailAddresses?.[0]?.value || '';
      const photoUrl = person.photos?.[0]?.url || '';

      if (name && phone) {
        // Clean phone number (strip spaces, hyphens, keep + or digits)
        const cleanPhone = phone.replace(/[^\d+]/g, '');
        contacts.push({
          name,
          phone: cleanPhone,
          email,
          photoUrl,
        });
      }
    }

    // If queryName is provided, find best fuzzy match
    let matched: ResolvedContact | null = null;
    if (queryName && queryName.trim()) {
      const q = queryName.trim().toLowerCase();
      matched =
        contacts.find((c) => c.name.toLowerCase() === q) ||
        contacts.find((c) => c.name.toLowerCase().includes(q)) ||
        contacts.find((c) => q.includes(c.name.toLowerCase())) ||
        null;
    }

    return NextResponse.json({
      contacts,
      matched,
      count: contacts.length,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch contacts' }, { status: 500 });
  }
}
