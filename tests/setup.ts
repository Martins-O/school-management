import { vi } from 'vitest';

vi.mock('next-auth', () => ({ getServerSession: vi.fn() }));
