import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/session';
import { recordAudit } from '@/lib/audit';
import { computeWorkerCounts, SuspensionEmployeeRow } from '@/lib/suspensionUtils';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const suspension = await prisma.suspensionRequest.findUnique({
      where: { id },
    });

    if (!suspension) {
      return NextResponse.json({ error: 'Suspension request not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, suspension });
  } catch (error: any) {
    console.error('Error fetching suspension request:', error);
    return NextResponse.json(
      { error: 'Failed to fetch suspension request' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();

    const data: any = {};

    const stringFields = [
      'companyName',
      'letterNo',
      'companyAddress',
      'enterpriseRegNo',
      'enterpriseRegDate',
      'meetingMinutesDate',
      'recipientType',
      'recipientTitle',
      'provinceName',
      'representativeId',
      'representativeName',
      'representativeRole',
      'reasonCategory',
      'reasonText',
      'durationLabel',
      'signLocation',
      'signatoryTitle',
      'signatoryName',
      'unionRepTitle',
      'unionRepName',
      'preparerTitle',
      'preparerName',
      'customSubject',
      'customIntro',
      'customBodyReason',
      'customBodyRequest',
      'customClosing',
      'page2Orientation',
      'meetingLocation',
      'meetingTime',
      'meetingAllowanceNote',
      'noticeRefNo',
      'noticeBodyExtra',
      'evidenceSummary',
      'status',
      'notes',
    ];

    for (const f of stringFields) {
      if (body[f] !== undefined) {
        data[f] = body[f];
      }
    }

    if (body.startDate) data.startDate = new Date(body.startDate);
    if (body.endDate) data.endDate = new Date(body.endDate);
    if (body.signDate) data.signDate = new Date(body.signDate);
    if (body.noticeDate) data.noticeDate = new Date(body.noticeDate);
    if (body.rowsPerPage !== undefined) data.rowsPerPage = Number(body.rowsPerPage) || 10;

    if (body.attachments !== undefined) {
      data.attachmentsJson = Array.isArray(body.attachments)
        ? JSON.stringify(body.attachments)
        : String(body.attachments);
    }

    if (body.meetingAttendees !== undefined) {
      data.meetingAttendeesJson = Array.isArray(body.meetingAttendees)
        ? JSON.stringify(body.meetingAttendees)
        : String(body.meetingAttendees);
    }

    if (body.meetingResolutions !== undefined) {
      data.meetingResolutionsJson = Array.isArray(body.meetingResolutions)
        ? JSON.stringify(body.meetingResolutions)
        : String(body.meetingResolutions);
    }

    if (body.evidenceFiles !== undefined) {
      data.evidenceFilesJson = Array.isArray(body.evidenceFiles)
        ? JSON.stringify(body.evidenceFiles)
        : String(body.evidenceFiles);
    }

    if (body.employees !== undefined) {
      const empRows: SuspensionEmployeeRow[] = Array.isArray(body.employees)
        ? body.employees
        : [];
      const counts = computeWorkerCounts(empRows);
      data.employeesJson = JSON.stringify(empRows);
      data.totalWorkers = counts.totalWorkers;
      data.femaleWorkers = counts.femaleWorkers;
      data.maleWorkers = counts.maleWorkers;
    }

    const updated = await prisma.suspensionRequest.update({
      where: { id },
      data,
    });

    await recordAudit({
      action: 'UPDATE',
      module: 'DISCIPLINARY',
      userId: session.userId,
      userRole: session.role,
      targetId: updated.id,
      targetName: updated.refNo,
      details: `Updated MLVT Work Suspension Request ${updated.refNo} (${updated.totalWorkers} workers)`,
    });

    return NextResponse.json({ success: true, suspension: updated });
  } catch (error: any) {
    console.error('Error updating suspension request:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update suspension request' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const deleted = await prisma.suspensionRequest.delete({
      where: { id },
    });

    await recordAudit({
      action: 'DELETE',
      module: 'DISCIPLINARY',
      userId: session.userId,
      userRole: session.role,
      targetId: id,
      targetName: deleted.refNo,
      details: `Deleted MLVT Work Suspension Request ${deleted.refNo}`,
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting suspension request:', error);
    return NextResponse.json(
      { error: 'Failed to delete suspension request' },
      { status: 500 }
    );
  }
}
