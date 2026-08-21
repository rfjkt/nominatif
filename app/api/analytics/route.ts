import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Event from '@/lib/models/Event';
import Personil from '@/lib/models/Personil';
import Satuan from '@/lib/models/Satuan';
import { getSession } from '@/lib/auth/session';
import { handleApiError, UnauthorizedError } from '@/lib/api/error-handler';

/**
 * GET /api/analytics
 * Dashboard analytics data
 */
export async function GET() {
  try {
    const session = await getSession();
    if (!session) throw new UnauthorizedError();

    await dbConnect();

    // Get current date info
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    // 1. Event statistics
    const [totalEvents, draftEvents, publishedEvents] = await Promise.all([
      Event.countDocuments(),
      Event.countDocuments({ status: 'draft' }),
      Event.countDocuments({ status: 'published' }),
    ]);

    // 2. Personil statistics
    const totalPersonil = await Personil.countDocuments();

    // 3. Top 5 events by personil count
    const topEvents = await Personil.aggregate([
      {
        $group: {
          _id: '$event_id',
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: 'events',
          localField: '_id',
          foreignField: '_id',
          as: 'event',
        },
      },
      { $unwind: '$event' },
      {
        $project: {
          _id: 1,
          title: '$event.title',
          date: '$event.date',
          count: 1,
        },
      },
    ]);

    // 4. Personil per satuan (top 10)
    const satuanStats = await Personil.aggregate([
      {
        $group: {
          _id: '$satuan_id',
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'satuans',
          localField: '_id',
          foreignField: '_id',
          as: 'satuan',
        },
      },
      { $unwind: '$satuan' },
      {
        $project: {
          _id: 1,
          kode: '$satuan.kode',
          nama: '$satuan.nama',
          count: 1,
        },
      },
    ]);

    // 5. Events per month (last 12 months)
    const monthlyEvents = await Event.aggregate([
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': -1, '_id.month': -1 } },
      { $limit: 12 },
    ]);

    // Format monthly data
    const monthNames = [
      'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
      'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
    ];
    
    const formattedMonthly = monthlyEvents
      .reverse()
      .map((item) => ({
        label: `${monthNames[item._id.month - 1]} ${item._id.year}`,
        count: item.count,
      }));

    // 6. Recent activity (last 5 events created)
    const recentEvents = await Event.find()
      .select('title date status createdAt')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();

    return NextResponse.json({
      success: true,
      data: {
        overview: {
          totalEvents,
          draftEvents,
          publishedEvents,
          totalPersonil,
        },
        topEvents,
        satuanStats,
        monthlyEvents: formattedMonthly,
        recentEvents,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
