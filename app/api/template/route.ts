import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { generateTemplate } from '@/lib/utils/excelParser';

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const buffer = generateTemplate();

  return new NextResponse(buffer as any, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="Template_Nominatif_Polri.xlsx"',
    },
  });
}
