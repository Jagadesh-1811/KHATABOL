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
      'https://people.googleapis.com/v1/people/me/connections?personFields=names,phoneNumbers,photos,emailAddresses&pageSize=500',
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: 'application/json',
        },
      }
    );

    if (!res.ok) {
      const err = await res.text();
      console.warn('Google People API error:', res.status, err);
      return NextResponse.json({ contacts: [], matched: null, error: err }, { status: res.status });
    }

    const data = await res.json();
    const connections = data.connections || [];

    const contacts: ResolvedContact[] = [];

    for (const person of connections) {
      const name = person.names?.[0]?.displayName || person.names?.[0]?.givenName || '';
      const phone = person.phoneNumbers?.[0]?.value || '';
      const email = person.emailAddresses?.[0]?.value || '';
      const photoUrl = person.photos?.[0]?.url || '';

      if (name && phone) {
        // Clean phone number (strip whitespace, hyphens, non-digits except +)
        const cleanPhone = phone.replace(/[^\d+]/g, '');
        contacts.push({
          name,
          phone: cleanPhone,
          email,
          photoUrl,
        });
      }
    }

    // If queryName is provided, perform intelligent fuzzy/phonetic match
    let matched: ResolvedContact | null = null;
    if (queryName && queryName.trim()) {
      const q = queryName.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
      
      // 1. Exact match
      matched = contacts.find((c) => {
        const cName = c.name.toLowerCase().replace(/[^a-z0-9]/g, '');
        return cName === q;
      }) || null;

      // 2. Contains match
      if (!matched) {
        matched = contacts.find((c) => {
          const cName = c.name.toLowerCase().replace(/[^a-z0-9]/g, '');
          return cName.includes(q) || q.includes(cName);
        }) || null;
      }

      // 3. First word / token match (e.g. "Ramesh" in "Ramesh Babu")
      if (!matched) {
        matched = contacts.find((c) => {
          const parts = c.name.toLowerCase().split(/\s+/);
          return parts.some((p) => p.includes(q) || q.includes(p));
        }) || null;
      }
    }

    return NextResponse.json({
      contacts,
      matched,
      count: contacts.length,
    });
  } catch (error: any) {
    console.error('Google contacts sync error:', error);
    return NextResponse.json({ error: error.message || 'Failed to fetch contacts' }, { status: 500 });
  }
}
