import { NextResponse } from 'next/server';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, Content-Encoding, Accept-Encoding',
};

export function GET() {
  return NextResponse.json({
    rules: [{ pathPattern: '/api/actions/close-dust', apiPath: '/api/actions/close-dust' }],
  }, { headers: cors });
}

export function OPTIONS() {
  return new NextResponse(null, { headers: cors });
}
