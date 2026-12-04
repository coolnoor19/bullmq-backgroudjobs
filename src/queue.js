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

import { randomUUID } from "node:crypto"
import { EventEmitter } from "node:events"
const jobs = [];

const PRIORITY = {
  P1: 1,
  P2: 2,
  P3: 3
};


// export function addJob(data) {
//     const now = new Date();
//   const job = {
//     id: randomUUID(),
//     data,
//     status: "waiting",
//     attemptsMade: 0,

//     result: null,
//     error: null,
//     createdAt: now,

//     startedAt: null,
//     completedAt: null,
//     failedAt: null,

//     updatedAt: now,
//     processingTime: null
//   };

//   jobs.push(job);

//   console.log("Job added:", job.id);

//   return job;
// }

// adding priority to the job

export const queueEvents = new EventEmitter();

export function addJob(data) {
  const now = new Date();

  const priority = data.priority || "P3";

  if (!Object.hasOwn(PRIORITY, priority)) {
    throw new Error("Invalid job priority");
  }

  const job = {
    id: randomUUID(),
    data,
    priority,
    priorityValue: PRIORITY[priority],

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

  console.log(
    `[Queue] Job added: ${job.id} | Priority: ${job.priority}`
  );

  // Notify the worker
  queueEvents.emit("jobAdded", job);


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

// export function getNextJob() {
//   const job = jobs.find(
//     job => job.status === "waiting"
//   );

//   if (!job) return null;

//   const now = new Date();

//   job.status = "active";
//   job.startedAt = now;
//   job.updatedAt = now;

//   job.waitingTime =
//     now.getTime() - job.createdAt.getTime();

//   return job;
// }


// previously FIFO is been used, but now we are going to use priority based job processing. For that reason, we are going to use the below code snippet.
export function getNextJob(allowedPriorities = ["P1", "P2", "P3"]) {
  const eligibleJobs = jobs
    .filter(job =>
      job.status === "waiting" &&
      allowedPriorities.includes(job.priority)
    )
    .sort((a, b) => {
      // Higher priority first
      if (a.priorityValue !== b.priorityValue) {
        return a.priorityValue - b.priorityValue;
      }

      // FIFO when priorities are equal
      return a.createdAt.getTime() - b.createdAt.getTime();
    });

  const job = eligibleJobs[0];

  if (!job) return null;

  const now = new Date();

  job.status = "active";
  job.startedAt = now;
  job.updatedAt = now;
  job.waitingTime = now.getTime() - job.createdAt.getTime();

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
  if (!status)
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


  // 6. Define a common 60-second time window
  const now = Date.now();

  const windowMs = 60 * 1000;

  const windowStart = now - windowMs;


  // 7. Calculate throughput
  // Successfully completed jobs in the last 60 seconds
  const completedLastMinute = jobs.filter(job => {
    if (!job.completedAt) return false;

    const completedTime = job.completedAt.getTime();

    return (
      completedTime >= windowStart &&
      completedTime <= now
    );
  }).length;


  const throughputPerSecond = Number(
    (completedLastMinute / 60).toFixed(2)
  );


  // 8. Calculate arrival rate
  // Newly created jobs in the last 60 seconds
  const incomingLastMinute = jobs.filter(job => {
    const createdTime = job.createdAt.getTime();

    return (
      createdTime >= windowStart &&
      createdTime <= now
    );
  }).length;


  const arrivalPerSecond = Number(
    (incomingLastMinute / 60).toFixed(2)
  );


  // 9. Return all statistics
  return {
    total: jobs.length,

    waiting,
    active,
    completed,
    failed,

    performance: {
      averageWaitingTime: Math.round(
        averageWaitingTime
      ),

      averageProcessingTime: Math.round(
        averageProcessingTime
      ),

      throughput: {
        completedLastMinute,
        jobsPerMinute: completedLastMinute,
        jobsPerSecond: throughputPerSecond
      },

      arrivalRate: {
        incomingLastMinute,
        jobsPerMinute: incomingLastMinute,
        jobsPerSecond: arrivalPerSecond
      }
    }
  };
}

