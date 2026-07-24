import { NextResponse } from 'next/server';
import { incrementClick } from '@/lib/db';

export async function GET(request, { params }) {
  try {
    const { slug } = await params;
    
    if (!slug) {
      return NextResponse.redirect(new URL('/', request.url));
    }
    
    // Decode Thai characters or URL encoding
    const decodedSlug = decodeURIComponent(slug);
    
    // Increment click count in the local database
    const faculty = await incrementClick(decodedSlug);
    
    if (faculty && faculty.targetUrl) {
      // Redirect to the actual Google Drive file URL
      return NextResponse.redirect(new URL(faculty.targetUrl));
    }
    
    // Fallback if faculty is not found
    return NextResponse.redirect(new URL('/', request.url));
  } catch (error) {
    console.error('Error handling redirect:', error);
    return NextResponse.redirect(new URL('/', request.url));
  }
}
