import { getDb } from '@/mocks/db';

type Paced = { duration: number; startedAt: string };

function pace(job: Paced, done: number) {
  job.duration = 600_000;
  job.startedAt = new Date(Date.now() - job.duration * done).toISOString();
}

export function slowJob(jobId: string, done: number) {
  const job = getDb().jobs.find((entry) => entry.id === jobId);
  if (job) pace(job, done);
}

// Slowing a job after the page has fetched it leaves the test waiting on the next poll, which
// can miss waitFor's window on a busy machine. This sets the pace as the job is created.
export function slowNextJob(done: number) {
  const { jobs } = getDb();
  const push = jobs.push.bind(jobs);
  jobs.push = (...added) => {
    for (const job of added) pace(job, done);
    return push(...added);
  };
}
