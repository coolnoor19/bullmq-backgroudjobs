// const jobs = []

// export function addJob(data){
//  const job = {
//     id: Date.now().toString(),
//     data,
//     status:"waiting",
//     createdAt: new Date()
//  }

//  jobs.push(job);

//  console.log("Job added:", job.id);

//  return job;
// }

// export function getNextJob() {
//   return jobs.find(job => job.status === "waiting");
// }

// export function getAllJobs() {
//   return jobs;
// }

import { randomUUID  } from "node:crypto"
const jobs = [];

export function addJob(data) {
    const now = new Date();
  const job = {
    id: randomUUID(),
    data,
    status: "waiting",
    attemptsMade: 0,

    result: null,
    error: null,
    createdAt: now,

    startedAt: null,
    completedAt: null,
    failedAt: null,

    updatedAt: now,
    processingTime: null
  };

  jobs.push(job);

  console.log("Job added:", job.id);

  return job;
}

// export function getNextJob() {
//   const job = jobs.find(
//     job => job.status === "waiting"
//   );

//   if (!job) return null;

//    // Claim the job immediately
//   job.status = "active";
//   job.startedAt = new Date();
//   job.updatedAt = new Date();

//   return job;
// }

export function getNextJob() {
  const job = jobs.find(
    job => job.status === "waiting"
  );

  if (!job) return null;

  const now = new Date();

  job.status = "active";
  job.startedAt = now;
  job.updatedAt = now;

  job.waitingTime =
    now.getTime() - job.createdAt.getTime();

  return job;
}


export function completeJob(jobId, result) {
  const job = jobs.find(job => job.id === jobId);

  if (!job) return null;

  const now = new Date();

  job.status = "completed";
  job.result = result;
  job.completedAt = now;
  job.updatedAt = now;

  job.processingTime =
    now.getTime() - job.startedAt.getTime();

  return job;
}

export function failJob(jobId, error) {
  const job = jobs.find(job => job.id === jobId);

  if (!job) return null;

  const now = new Date();

  job.status = "failed";
  job.error = error.message;
  job.failedAt = now;
  job.updatedAt = now;

  job.processingTime =
    now.getTime() - job.startedAt.getTime();

  return job;
}

export function getJobById(jobId) {
  return jobs.find(job => job.id === jobId) || null;
}

export function getAllJobs(status) {
    if(!status)
        return jobs;

    return jobs.filter(job => job.status === status);
}

// export function getJobStats() {
//   return {
//     total: jobs.length,
//     waiting: jobs.filter(j => j.status === "waiting").length,
//     active: jobs.filter(j => j.status === "active").length,
//     completed: jobs.filter(j => j.status === "completed").length,
//     failed: jobs.filter(j => j.status === "failed").length
//   };
// }


export function getJobStats() {
  // 1. Count jobs by status
  const waiting = jobs.filter(
    job => job.status === "waiting"
  ).length;

  const active = jobs.filter(
    job => job.status === "active"
  ).length;

  const completed = jobs.filter(
    job => job.status === "completed"
  ).length;

  const failed = jobs.filter(
    job => job.status === "failed"
  ).length;

  // 2. Jobs that have started processing
  const startedJobs = jobs.filter(
    job => job.waitingTime !== undefined
  );

  // 3. Jobs whose processing has finished
  const finishedJobs = jobs.filter(
    job => job.processingTime !== null
  );

  // 4. Calculate average waiting time
  const totalWaitingTime = startedJobs.reduce(
    (total, job) => total + job.waitingTime,
    0
  );

  const averageWaitingTime = startedJobs.length
    ? totalWaitingTime / startedJobs.length
    : 0;

  // 5. Calculate average processing time
  const totalProcessingTime = finishedJobs.reduce(
    (total, job) => total + job.processingTime,
    0
  );

  const averageProcessingTime = finishedJobs.length
    ? totalProcessingTime / finishedJobs.length
    : 0;

    // Calculate throughput over the last 60 seconds
const now = Date.now();

const windowMs = 60 * 1000;

const completedLastMinute = jobs.filter(job => {
  if (!job.completedAt) return false;

  return (
    job.completedAt.getTime() >= now - windowMs
  );
}).length;

const throughputPerMinute = completedLastMinute;

const throughputPerSecond =
  Number((completedLastMinute / 60).toFixed(2));

  return {
    total: jobs.length,
    waiting,
    active,
    completed,
    failed,

    performance: {
      averageWaitingTime: Math.round(averageWaitingTime),
      averageProcessingTime: Math.round(averageProcessingTime),
      throughput: {
          completedLastMinute,
          jobsPerMinute: throughputPerMinute,
          jobsPerSecond: throughputPerSecond
}
    }
  };
}

