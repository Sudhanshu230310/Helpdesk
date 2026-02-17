import express from 'express';
import prisma from '../prismaClient.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import { sendOtpEmail } from '../utils/email.js';

const router = express.Router();

// Helper to build category data
function buildCategory({ department, worksCategory, itCategory }) {
  if (department === 'WORKS_ESTATE') {
    return { department, worksCategory, itCategory: null };
  }
  if (department === 'IT') {
    return { department, worksCategory: null, itCategory };
  }
  return { department, worksCategory: null, itCategory: null };
}

// Student: create ticket ("Raise Ticket")
router.post(
  '/',
  authenticate,
  authorizeRoles('STUDENT'),
  async (req, res) => {
    try {
      const {
        subject,
        message,
        location,
        contactNo,
        priority,
        department,
        worksCategory,
        itCategory,
      } = req.body;

      if (!subject || !message || !location || !contactNo || !priority || !department) {
        return res.status(400).json({ message: 'Missing required fields' });
      }

      const category = buildCategory({ department, worksCategory, itCategory });

      const ticket = await prisma.ticket.create({
        data: {
          subject,
          message,
          location,
          contactNo,
          priority,
          status: 'PENDING',
          department: category.department,
          worksCategory: category.worksCategory,
          itCategory: category.itCategory,
          studentId: req.user.id,
        },
      });

      res.status(201).json({ ticket });
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: 'Internal server error' });
    }
  }
);

// Student: list own tickets ("Existing Tickets")
router.get(
  '/mine',
  authenticate,
  authorizeRoles('STUDENT'),
  async (req, res) => {
    try {
      const tickets = await prisma.ticket.findMany({
        where: { studentId: req.user.id },
        orderBy: { createdAt: 'desc' },
        include: {
          assignments: {
            include: { worker: { select: { id: true, name: true, email: true, fieldOfWork: true } } },
          },
        },
      });
      res.json({ tickets });
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: 'Internal server error' });
    }
  }
);

// Get single ticket (any authenticated user with access can see basic info)
router.get('/:id', authenticate, async (req, res) => {
  const id = Number(req.params.id);
  try {
    const ticket = await prisma.ticket.findUnique({
      where: { id },
      include: {
        student: { select: { id: true, name: true, email: true } },
        assignments: {
          include: { worker: { select: { id: true, name: true, email: true, fieldOfWork: true } } },
        },
      },
    });
    if (!ticket) return res.status(404).json({ message: 'Ticket not found' });

    // Students can only view their own tickets
    if (req.user.role === 'STUDENT' && ticket.studentId !== req.user.id) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    res.json({ ticket });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Admin: list pending tickets (status PENDING or ASSIGNED or WORK_DONE or AWAITING_STUDENT_OTP)
router.get(
  '/admin/pending',
  authenticate,
  authorizeRoles('ADMIN'),
  async (req, res) => {
    try {
      const tickets = await prisma.ticket.findMany({
        where: {
          status: { in: ['PENDING', 'ASSIGNED', 'WORK_DONE', 'AWAITING_STUDENT_OTP'] },
        },
        orderBy: { createdAt: 'asc' },
        include: {
          student: { select: { id: true, name: true, email: true } },
          assignments: {
            include: {
              worker: { select: { id: true, name: true, email: true, fieldOfWork: true } },
            },
          },
        },
      });
      res.json({ tickets });
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: 'Internal server error' });
    }
  }
);

// Admin: assign ticket to worker
router.post(
  '/admin/:id/assign',
  authenticate,
  authorizeRoles('ADMIN'),
  async (req, res) => {
    const id = Number(req.params.id);
    const { workerId } = req.body;
    if (!workerId) return res.status(400).json({ message: 'workerId is required' });

    try {
      const ticket = await prisma.ticket.findUnique({ where: { id } });
      if (!ticket) return res.status(404).json({ message: 'Ticket not found' });

      const worker = await prisma.user.findUnique({ where: { id: workerId } });
      if (!worker || worker.role !== 'WORKER') {
        return res.status(400).json({ message: 'Invalid worker' });
      }

      const assignment = await prisma.assignment.create({
        data: {
          ticketId: ticket.id,
          workerId: worker.id,
          status: 'ASSIGNED',
        },
      });

      await prisma.ticket.update({
        where: { id: ticket.id },
        data: { status: 'ASSIGNED' },
      });

      res.json({ assignment });
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: 'Internal server error' });
    }
  }
);

// Worker: view assigned work
router.get(
  '/worker/assigned',
  authenticate,
  authorizeRoles('WORKER'),
  async (req, res) => {
    try {
      const assignments = await prisma.assignment.findMany({
        where: { workerId: req.user.id },
        include: {
          ticket: {
            include: {
              student: { select: { id: true, name: true, email: true } },
            },
          },
        },
        orderBy: { assignedAt: 'asc' },
      });
      res.json({ assignments });
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: 'Internal server error' });
    }
  }
);

// Worker: mark ticket as work done
router.post(
  '/worker/:id/mark-done',
  authenticate,
  authorizeRoles('WORKER'),
  async (req, res) => {
    const ticketId = Number(req.params.id);
    try {
      const assignment = await prisma.assignment.findFirst({
        where: { ticketId, workerId: req.user.id },
      });
      if (!assignment) {
        return res.status(404).json({ message: 'Assignment not found for this worker' });
      }

      const updatedAssignment = await prisma.assignment.update({
        where: { id: assignment.id },
        data: {
          status: 'WORK_DONE',
          completedAt: new Date(),
        },
      });

      await prisma.ticket.update({
        where: { id: ticketId },
        data: { status: 'WORK_DONE' },
      });

      res.json({ assignment: updatedAssignment });
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: 'Internal server error' });
    }
  }
);

// Admin: approve work and send OTP to student
router.post(
  '/admin/:id/approve',
  authenticate,
  authorizeRoles('ADMIN'),
  async (req, res) => {
    const ticketId = Number(req.params.id);
    try {
      const ticket = await prisma.ticket.findUnique({
        where: { id: ticketId },
        include: { student: true },
      });
      if (!ticket) return res.status(404).json({ message: 'Ticket not found' });

      if (ticket.status !== 'WORK_DONE') {
        return res.status(400).json({ message: 'Ticket is not marked as WORK_DONE by worker' });
      }

      const code = Math.floor(100000 + Math.random() * 900000).toString();
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

      await prisma.oTP.create({
        data: {
          code,
          ticketId: ticket.id,
          userId: ticket.studentId,
          expiresAt,
        },
      });

      await prisma.ticket.update({
        where: { id: ticket.id },
        data: { status: 'AWAITING_STUDENT_OTP' },
      });

      await prisma.assignment.updateMany({
        where: { ticketId: ticket.id, status: 'WORK_DONE' },
        data: { approvedAt: new Date() },
      });

      await sendOtpEmail({
        to: ticket.student.email,
        name: ticket.student.name,
        code,
        ticketId: ticket.id,
      });

      res.json({ message: 'OTP generated and sent to student' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: 'Internal server error' });
    }
  }
);

// Student: verify OTP to confirm completion
router.post(
  '/student/:id/verify-otp',
  authenticate,
  authorizeRoles('STUDENT'),
  async (req, res) => {
    const ticketId = Number(req.params.id);
    const { code } = req.body;
    if (!code) return res.status(400).json({ message: 'OTP code is required' });

    try {
      const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
      if (!ticket || ticket.studentId !== req.user.id) {
        return res.status(404).json({ message: 'Ticket not found' });
      }

      const otpRecord = await prisma.oTP.findFirst({
        where: {
          ticketId,
          userId: req.user.id,
          verified: false,
          expiresAt: { gt: new Date() },
        },
        orderBy: { createdAt: 'desc' },
      });

      if (!otpRecord) {
        return res.status(400).json({ message: 'No valid OTP found or OTP expired' });
      }

      if (otpRecord.code !== code) {
        return res.status(400).json({ message: 'Invalid OTP' });
      }

      await prisma.$transaction([
        prisma.oTP.update({
          where: { id: otpRecord.id },
          data: { verified: true },
        }),
        prisma.ticket.update({
          where: { id: ticketId },
          data: { status: 'DONE' },
        }),
        prisma.assignment.updateMany({
          where: { ticketId },
          data: { status: 'DONE' },
        }),
      ]);

      res.json({ message: 'Ticket marked as DONE' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: 'Internal server error' });
    }
  }
);

export default router;

