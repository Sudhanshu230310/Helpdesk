import express from 'express';
import bcrypt from 'bcryptjs';
import prisma from '../prismaClient.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';

const router = express.Router();

// Admin: add worker
router.post(
  '/workers',
  authenticate,
  authorizeRoles('ADMIN'),
  async (req, res) => {
    try {
      const { name, email, password, contactNo, fieldOfWork } = req.body;
      if (!name || !email || !password || !fieldOfWork) {
        return res.status(400).json({ message: 'Missing required fields' });
      }

      const existing = await prisma.user.findUnique({ where: { email } });
      if (existing) {
        return res.status(400).json({ message: 'Email already in use' });
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const worker = await prisma.user.create({
        data: {
          name,
          email,
          passwordHash,
          contactNo,
          fieldOfWork,
          role: 'WORKER',
        },
      });

      res.status(201).json({
        worker: {
          id: worker.id,
          name: worker.name,
          email: worker.email,
          contactNo: worker.contactNo,
          fieldOfWork: worker.fieldOfWork,
        },
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: 'Internal server error' });
    }
  }
);

// Admin: list all workers
router.get(
  '/workers',
  authenticate,
  authorizeRoles('ADMIN'),
  async (req, res) => {
    try {
      const workers = await prisma.user.findMany({
        where: { role: 'WORKER' },
        select: {
          id: true,
          name: true,
          email: true,
          contactNo: true,
          fieldOfWork: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
      });
      res.json({ workers });
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: 'Internal server error' });
    }
  }
);

export default router;

