import "../src/lib/config/load-env";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function daysFromNow(days: number, hourIst = 10, minuteIst = 0): Date {
  const now = new Date();
  const target = new Date(now.getTime() + days * 86_400_000);
  const dateStr = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(target);
  const hh = String(hourIst).padStart(2, "0");
  const mm = String(minuteIst).padStart(2, "0");
  return new Date(`${dateStr}T${hh}:${mm}:00.000+05:30`);
}

async function seedRohan() {
  const rohan = await prisma.student.upsert({
    where: { slug: "rohan" },
    update: {
      name: "Rohan Deshmukh",
      email: "rohan@brainheaters.demo",
      semester: 5,
      branch: "Computer Engineering",
      university: "Mumbai University",
      regulationYear: "R-2019",
      dailyTargetMinutes: 180,
      timezone: "Asia/Kolkata",
    },
    create: {
      slug: "rohan",
      name: "Rohan Deshmukh",
      email: "rohan@brainheaters.demo",
      semester: 5,
      branch: "Computer Engineering",
      university: "Mumbai University",
      regulationYear: "R-2019",
      dailyTargetMinutes: 180,
      timezone: "Asia/Kolkata",
    },
  });

  const os = await prisma.subject.upsert({
    where: { studentId_code: { studentId: rohan.id, code: "CSC501" } },
    update: {
      name: "Operating Systems",
      examDate: daysFromNow(4, 10, 30),
      atktStatus: true,
    },
    create: {
      studentId: rohan.id,
      name: "Operating Systems",
      code: "CSC501",
      examDate: daysFromNow(4, 10, 30),
      atktStatus: true,
    },
  });

  const dbms = await prisma.subject.upsert({
    where: { studentId_code: { studentId: rohan.id, code: "CSC502" } },
    update: {
      name: "Database Management Systems",
      examDate: daysFromNow(18, 10, 30),
      atktStatus: false,
    },
    create: {
      studentId: rohan.id,
      name: "Database Management Systems",
      code: "CSC502",
      examDate: daysFromNow(18, 10, 30),
      atktStatus: false,
    },
  });

  // OS materials: 13/31 pages = 42%, 18 pages remaining in Modules 3 & 4; 0/3 PYQs done
  const osMaterials = [
    {
      materialType: "BH_NOTES" as const,
      title: "Module 1 & 2: OS Architecture & CPU Scheduling",
      totalPages: 13,
      completedPages: 13,
      totalItems: 2,
      completedItems: 2,
      lastAccessedAt: daysFromNow(-2, 20, 15),
    },
    {
      materialType: "BH_NOTES" as const,
      title: "Module 3 & 4: Deadlocks & Memory Management",
      totalPages: 18,
      completedPages: 0,
      totalItems: 2,
      completedItems: 0,
      lastAccessedAt: daysFromNow(-1, 19, 0),
    },
    {
      materialType: "PYQ" as const,
      title: "Mumbai University OS PYQ Papers (Last 3 Exams)",
      totalPages: 0,
      completedPages: 0,
      totalItems: 3,
      completedItems: 0,
      lastAccessedAt: null,
    },
    {
      materialType: "VIVA_IMP" as const,
      title: "OS Practical & Oral VIVA IMP Bank",
      totalPages: 0,
      completedPages: 0,
      totalItems: 10,
      completedItems: 4,
      lastAccessedAt: daysFromNow(-3, 17, 0),
    },
    {
      materialType: "BH_NOTES" as const,
      title: "DBMS Complete BH Notes (Modules 1-4)",
      totalPages: 36,
      completedPages: 24,
      totalItems: 4,
      completedItems: 3,
      lastAccessedAt: daysFromNow(-1, 15, 30),
      subjectId: dbms.id,
    },
    {
      materialType: "PYQ" as const,
      title: "DBMS Semester PYQ Papers",
      totalPages: 0,
      completedPages: 0,
      totalItems: 3,
      completedItems: 2,
      lastAccessedAt: daysFromNow(-2, 16, 0),
      subjectId: dbms.id,
    },
  ];

  for (const m of osMaterials) {
    const subjectId = m.subjectId ?? os.id;
    await prisma.studyMaterialProgress.upsert({
      where: {
        studentId_subjectId_materialType_title: {
          studentId: rohan.id,
          subjectId,
          materialType: m.materialType,
          title: m.title,
        },
      },
      update: {
        totalPages: m.totalPages,
        completedPages: m.completedPages,
        totalItems: m.totalItems,
        completedItems: m.completedItems,
        lastAccessedAt: m.lastAccessedAt,
      },
      create: {
        studentId: rohan.id,
        subjectId,
        materialType: m.materialType,
        title: m.title,
        totalPages: m.totalPages,
        completedPages: m.completedPages,
        totalItems: m.totalItems,
        completedItems: m.completedItems,
        lastAccessedAt: m.lastAccessedAt,
      },
    });
  }

  const modules = [
    {
      subjectId: os.id,
      moduleNumber: 1,
      moduleName: "OS Overview & System Calls",
      quizScore: 78,
      labScore: 84,
      quizAttempts: 2,
      labAttempts: 1,
    },
    {
      subjectId: os.id,
      moduleNumber: 2,
      moduleName: "Process & CPU Scheduling",
      quizScore: 66,
      labScore: 72,
      quizAttempts: 2,
      labAttempts: 1,
    },
    {
      subjectId: os.id,
      moduleNumber: 3,
      moduleName: "Deadlocks",
      quizScore: 30,
      labScore: 40,
      quizAttempts: 2,
      labAttempts: 1,
    },
    {
      subjectId: os.id,
      moduleNumber: 4,
      moduleName: "Memory Management",
      quizScore: 45,
      labScore: 52,
      quizAttempts: 1,
      labAttempts: 1,
    },
    {
      subjectId: os.id,
      moduleNumber: 5,
      moduleName: "File Systems & I/O",
      quizScore: null,
      labScore: null,
      quizAttempts: 0,
      labAttempts: 0,
    },
    {
      subjectId: dbms.id,
      moduleNumber: 1,
      moduleName: "ER Modeling & Relational Algebra",
      quizScore: 82,
      labScore: 85,
      quizAttempts: 2,
      labAttempts: 1,
    },
    {
      subjectId: dbms.id,
      moduleNumber: 2,
      moduleName: "Normalization & Functional Dependencies",
      quizScore: 64,
      labScore: 70,
      quizAttempts: 1,
      labAttempts: 1,
    },
    {
      subjectId: dbms.id,
      moduleNumber: 3,
      moduleName: "Transactions & Concurrency Control",
      quizScore: 54,
      labScore: null,
      quizAttempts: 1,
      labAttempts: 0,
    },
  ];

  for (const mod of modules) {
    await prisma.modulePerformance.upsert({
      where: {
        studentId_subjectId_moduleNumber: {
          studentId: rohan.id,
          subjectId: mod.subjectId,
          moduleNumber: mod.moduleNumber,
        },
      },
      update: {
        moduleName: mod.moduleName,
        quizScore: mod.quizScore,
        labScore: mod.labScore,
        quizAttempts: mod.quizAttempts,
        labAttempts: mod.labAttempts,
      },
      create: {
        studentId: rohan.id,
        ...mod,
      },
    });
  }

  const plutoNote = await prisma.agentArtifact.upsert({
    where: {
      studentId_agentType_artifactType_title: {
        studentId: rohan.id,
        agentType: "PLUTO",
        artifactType: "NOTE",
        title: "Banker's Algorithm",
      },
    },
    update: {
      subjectId: os.id,
      description: "Saved 2 days ago · Safety sequence walkthrough & Need matrix rules",
      content: `# Banker's Algorithm (Deadlock Avoidance)\n\n## Core Matrices\n- **Allocation[i][j]**: Resources currently held by process P_i.\n- **Max[i][j]**: Maximum demand declared by P_i.\n- **Need[i][j] = Max[i][j] - Allocation[i][j]**\n- **Available[j]**: Unallocated resource instances.\n\n## Safety Algorithm Steps\n1. Initialize \`Work = Available\` and \`Finish[i] = false\` for all processes.\n2. Find process \`i\` such that \`Finish[i] == false\` and \`Need[i] <= Work\`.\n3. If found, update \`Work = Work + Allocation[i]\`, \`Finish[i] = true\`, and repeat.\n4. If all \`Finish[i] == true\`, the system is in a **Safe State**; otherwise, **Unsafe (Potential Deadlock)**.\n\n## Exam Tip\nAlways show the computed **Need Matrix** explicitly first — Mumbai University awards step marks for Need + Safe Sequence verification.`,
      metadata: { moduleNumber: 3, moduleName: "Deadlocks", savedDaysAgo: 2 },
      isAiGenerated: false,
      deepLink: "/artifacts/rohan-pluto-bankers",
    },
    create: {
      id: "rohan-pluto-bankers",
      studentId: rohan.id,
      subjectId: os.id,
      agentType: "PLUTO",
      artifactType: "NOTE",
      title: "Banker's Algorithm",
      description: "Saved 2 days ago · Safety sequence walkthrough & Need matrix rules",
      content: `# Banker's Algorithm (Deadlock Avoidance)\n\n## Core Matrices\n- **Allocation[i][j]**: Resources currently held by process P_i.\n- **Max[i][j]**: Maximum demand declared by P_i.\n- **Need[i][j] = Max[i][j] - Allocation[i][j]**\n- **Available[j]**: Unallocated resource instances.\n\n## Safety Algorithm Steps\n1. Initialize \`Work = Available\` and \`Finish[i] = false\` for all processes.\n2. Find process \`i\` such that \`Finish[i] == false\` and \`Need[i] <= Work\`.\n3. If found, update \`Work = Work + Allocation[i]\`, \`Finish[i] = true\`, and repeat.\n4. If all \`Finish[i] == true\`, the system is in a **Safe State**; otherwise, **Unsafe (Potential Deadlock)**.\n\n## Exam Tip\nAlways show the computed **Need Matrix** explicitly first — Mumbai University awards step marks for Need + Safe Sequence verification.`,
      metadata: { moduleNumber: 3, moduleName: "Deadlocks", savedDaysAgo: 2 },
      isAiGenerated: false,
      deepLink: "/artifacts/rohan-pluto-bankers",
    },
  });

  await prisma.agentArtifact.upsert({
    where: {
      studentId_agentType_artifactType_title: {
        studentId: rohan.id,
        agentType: "KABIR",
        artifactType: "QBANK",
        title: "Deadlocks Practice QBank",
      },
    },
    update: {
      subjectId: os.id,
      description: "AI-Generated Practice QBank · 12 exam-style Deadlocks questions",
      content: `# Kabir Practice QBank: OS Module 3 — Deadlocks\n\n> **Notice**: AI-generated practice set (not official previous year papers).\n\n1. **State and prove the 4 Coffman conditions** for deadlock (5 Marks).\n2. **Numerical**: Given 5 processes P0–P4 and 3 resource types A(10), B(5), C(7), verify whether the snapshot is safe using Banker's Algorithm (10 Marks).\n3. **Compare Deadlock Prevention vs Avoidance vs Detection** using Resource Allocation Graphs (6 Marks).\n4. **Short Note**: Recovery from deadlock via process termination vs resource preemption (4 Marks).`,
      metadata: { moduleNumber: 3, questionCount: 12, difficulty: "Medium-Hard" },
      isAiGenerated: true,
      deepLink: "/artifacts/rohan-kabir-deadlocks",
    },
    create: {
      id: "rohan-kabir-deadlocks",
      studentId: rohan.id,
      subjectId: os.id,
      agentType: "KABIR",
      artifactType: "QBANK",
      title: "Deadlocks Practice QBank",
      description: "AI-Generated Practice QBank · 12 exam-style Deadlocks questions",
      content: `# Kabir Practice QBank: OS Module 3 — Deadlocks\n\n> **Notice**: AI-generated practice set (not official previous year papers).\n\n1. **State and prove the 4 Coffman conditions** for deadlock (5 Marks).\n2. **Numerical**: Given 5 processes P0–P4 and 3 resource types A(10), B(5), C(7), verify whether the snapshot is safe using Banker's Algorithm (10 Marks).\n3. **Compare Deadlock Prevention vs Avoidance vs Detection** using Resource Allocation Graphs (6 Marks).\n4. **Short Note**: Recovery from deadlock via process termination vs resource preemption (4 Marks).`,
      metadata: { moduleNumber: 3, questionCount: 12, difficulty: "Medium-Hard" },
      isAiGenerated: true,
      deepLink: "/artifacts/rohan-kabir-deadlocks",
    },
  });

  await prisma.agentArtifact.upsert({
    where: {
      studentId_agentType_artifactType_title: {
        studentId: rohan.id,
        agentType: "LILIC",
        artifactType: "DOUBT",
        title: "Thrashing vs Page Fault Frequency",
      },
    },
    update: {
      subjectId: os.id,
      description: "Recent Lilic doubt · Memory Management Module 4",
      content: `# Doubt: How does Thrashing differ from a normal high Page Fault Rate?\n\n**Lilic Summary:**\n- A temporary spike in page faults occurs when a process switches working sets.\n- **Thrashing** occurs when total frames allocated < minimum working-set frames across active processes, causing the OS to spend more time swapping pages than executing instructions, driving CPU utilization sharply down.`,
      metadata: { moduleNumber: 4, resolved: true },
      isAiGenerated: true,
      deepLink: "/artifacts/rohan-lilic-thrashing",
    },
    create: {
      id: "rohan-lilic-thrashing",
      studentId: rohan.id,
      subjectId: os.id,
      agentType: "LILIC",
      artifactType: "DOUBT",
      title: "Thrashing vs Page Fault Frequency",
      description: "Recent Lilic doubt · Memory Management Module 4",
      content: `# Doubt: How does Thrashing differ from a normal high Page Fault Rate?\n\n**Lilic Summary:**\n- A temporary spike in page faults occurs when a process switches working sets.\n- **Thrashing** occurs when total frames allocated < minimum working-set frames across active processes, causing the OS to spend more time swapping pages than executing instructions, driving CPU utilization sharply down.`,
      metadata: { moduleNumber: 4, resolved: true },
      isAiGenerated: true,
      deepLink: "/artifacts/rohan-lilic-thrashing",
    },
  });

  void plutoNote;

  const rohanTasks = [
    {
      idempotencyKey: "seed-rohan-os-overdue-1",
      subjectId: os.id,
      title: "Complete Module 3 Deadlocks BH Notes (Pages 1–10)",
      description: "Finish Coffman conditions and Resource Allocation Graph section.",
      scheduledAt: daysFromNow(-1, 18, 0),
      durationMinutes: 45,
      priority: "CRITICAL" as const,
      status: "TODO" as const,
      source: "MANUAL" as const,
      completedAt: null,
    },
    {
      idempotencyKey: "seed-rohan-os-today-1",
      subjectId: os.id,
      title: "Revise Saved Pluto Note: Banker's Algorithm",
      description: "Work through one 5-process Safety Sequence problem.",
      scheduledAt: daysFromNow(0, 21, 0),
      durationMinutes: 35,
      priority: "HIGH" as const,
      status: "TODO" as const,
      source: "MANUAL" as const,
      completedAt: null,
    },
    {
      idempotencyKey: "seed-rohan-os-completed-1",
      subjectId: os.id,
      title: "CPU Scheduling Gantt Chart Practice",
      description: "Completed SJF, SRTF, and Round Robin numericals.",
      scheduledAt: daysFromNow(-2, 19, 0),
      durationMinutes: 50,
      priority: "MEDIUM" as const,
      status: "COMPLETED" as const,
      source: "MANUAL" as const,
      completedAt: daysFromNow(-2, 19, 50),
    },
  ];

  for (const t of rohanTasks) {
    await prisma.studyPlanTask.upsert({
      where: {
        studentId_idempotencyKey: {
          studentId: rohan.id,
          idempotencyKey: t.idempotencyKey,
        },
      },
      update: {
        title: t.title,
        description: t.description,
        scheduledAt: t.scheduledAt,
        durationMinutes: t.durationMinutes,
        priority: t.priority,
        status: t.status,
        completedAt: t.completedAt,
      },
      create: {
        studentId: rohan.id,
        ...t,
      },
    });
  }

  // Idempotent session seeding by clearing & inserting deterministic window only if count is 0
  const rohanSessionCount = await prisma.studySession.count({ where: { studentId: rohan.id } });
  if (rohanSessionCount === 0) {
    await prisma.studySession.createMany({
      data: [
        {
          studentId: rohan.id,
          subjectId: os.id,
          startedAt: daysFromNow(-4, 19, 0),
          endedAt: daysFromNow(-4, 20, 30),
          durationMinutes: 90,
          sessionType: "READING",
        },
        {
          studentId: rohan.id,
          subjectId: dbms.id,
          startedAt: daysFromNow(-3, 20, 0),
          endedAt: daysFromNow(-3, 21, 45),
          durationMinutes: 105,
          sessionType: "REVISION",
        },
        {
          studentId: rohan.id,
          subjectId: os.id,
          startedAt: daysFromNow(-2, 18, 30),
          endedAt: daysFromNow(-2, 20, 20),
          durationMinutes: 110,
          sessionType: "QUIZ",
        },
        {
          studentId: rohan.id,
          subjectId: dbms.id,
          startedAt: daysFromNow(-1, 15, 0),
          endedAt: daysFromNow(-1, 16, 15),
          durationMinutes: 75,
          sessionType: "READING",
        },
        {
          studentId: rohan.id,
          subjectId: os.id,
          startedAt: daysFromNow(0, 9, 0),
          endedAt: daysFromNow(0, 10, 0),
          durationMinutes: 60,
          sessionType: "REVISION",
        },
      ],
    });
  }
}

async function seedPriya() {
  const priya = await prisma.student.upsert({
    where: { slug: "priya" },
    update: {
      name: "Priya Patel",
      email: "priya@brainheaters.demo",
      semester: 6,
      branch: "Information Technology",
      university: "Gujarat Technological University",
      regulationYear: "2021",
      dailyTargetMinutes: 240,
      timezone: "Asia/Kolkata",
    },
    create: {
      slug: "priya",
      name: "Priya Patel",
      email: "priya@brainheaters.demo",
      semester: 6,
      branch: "Information Technology",
      university: "Gujarat Technological University",
      regulationYear: "2021",
      dailyTargetMinutes: 240,
      timezone: "Asia/Kolkata",
    },
  });

  const cn = await prisma.subject.upsert({
    where: { studentId_code: { studentId: priya.id, code: "3161608" } },
    update: { name: "Computer Networks", examDate: daysFromNow(2, 10, 0), atktStatus: false },
    create: {
      studentId: priya.id,
      name: "Computer Networks",
      code: "3161608",
      examDate: daysFromNow(2, 10, 0),
      atktStatus: false,
    },
  });

  const se = await prisma.subject.upsert({
    where: { studentId_code: { studentId: priya.id, code: "3161606" } },
    update: { name: "Software Engineering", examDate: daysFromNow(5, 10, 0), atktStatus: false },
    create: {
      studentId: priya.id,
      name: "Software Engineering",
      code: "3161606",
      examDate: daysFromNow(5, 10, 0),
      atktStatus: false,
    },
  });

  const dm = await prisma.subject.upsert({
    where: { studentId_code: { studentId: priya.id, code: "3161614" } },
    update: { name: "Data Mining", examDate: daysFromNow(7, 10, 0), atktStatus: false },
    create: {
      studentId: priya.id,
      name: "Data Mining",
      code: "3161614",
      examDate: daysFromNow(7, 10, 0),
      atktStatus: false,
    },
  });

  const materials = [
    {
      subjectId: cn.id,
      materialType: "BH_NOTES" as const,
      title: "CN Transport & Network Layer Notes",
      totalPages: 40,
      completedPages: 28,
      totalItems: 4,
      completedItems: 3,
    },
    {
      subjectId: cn.id,
      materialType: "PYQ" as const,
      title: "GTU CN Previous Year Papers",
      totalPages: 0,
      completedPages: 0,
      totalItems: 4,
      completedItems: 1,
    },
    {
      subjectId: se.id,
      materialType: "BH_NOTES" as const,
      title: "SE SDLC & Estimation BH Notes",
      totalPages: 30,
      completedPages: 18,
      totalItems: 3,
      completedItems: 2,
    },
    {
      subjectId: se.id,
      materialType: "PYQ" as const,
      title: "GTU SE PYQ Papers",
      totalPages: 0,
      completedPages: 0,
      totalItems: 3,
      completedItems: 0,
    },
    {
      subjectId: dm.id,
      materialType: "BH_NOTES" as const,
      title: "Data Mining Core Notes",
      totalPages: 28,
      completedPages: 14,
      totalItems: 3,
      completedItems: 1,
    },
    {
      subjectId: dm.id,
      materialType: "VIVA_IMP" as const,
      title: "Data Mining Practical VIVA IMPs",
      totalPages: 0,
      completedPages: 0,
      totalItems: 6,
      completedItems: 1,
    },
  ];

  for (const m of materials) {
    await prisma.studyMaterialProgress.upsert({
      where: {
        studentId_subjectId_materialType_title: {
          studentId: priya.id,
          subjectId: m.subjectId,
          materialType: m.materialType,
          title: m.title,
        },
      },
      update: {
        totalPages: m.totalPages,
        completedPages: m.completedPages,
        totalItems: m.totalItems,
        completedItems: m.completedItems,
        lastAccessedAt: daysFromNow(-1, 20, 0),
      },
      create: { studentId: priya.id, ...m, lastAccessedAt: daysFromNow(-1, 20, 0) },
    });
  }

  const mods = [
    {
      subjectId: cn.id,
      moduleNumber: 1,
      moduleName: "OSI Model & MAC Protocols",
      quizScore: 80,
      labScore: 85,
      quizAttempts: 2,
      labAttempts: 1,
    },
    {
      subjectId: cn.id,
      moduleNumber: 2,
      moduleName: "TCP Congestion Control",
      quizScore: 48,
      labScore: 55,
      quizAttempts: 2,
      labAttempts: 1,
    },
    {
      subjectId: cn.id,
      moduleNumber: 3,
      moduleName: "IP Routing & Subnetting",
      quizScore: 58,
      labScore: 62,
      quizAttempts: 1,
      labAttempts: 1,
    },
    {
      subjectId: se.id,
      moduleNumber: 1,
      moduleName: "Agile & Process Models",
      quizScore: 76,
      labScore: 80,
      quizAttempts: 1,
      labAttempts: 1,
    },
    {
      subjectId: se.id,
      moduleNumber: 2,
      moduleName: "COCOMO & Cost Estimation",
      quizScore: 44,
      labScore: null,
      quizAttempts: 1,
      labAttempts: 0,
    },
    {
      subjectId: dm.id,
      moduleNumber: 1,
      moduleName: "Association Rules (Apriori)",
      quizScore: 55,
      labScore: 60,
      quizAttempts: 1,
      labAttempts: 1,
    },
    {
      subjectId: dm.id,
      moduleNumber: 2,
      moduleName: "Hierarchical & K-Means Clustering",
      quizScore: null,
      labScore: null,
      quizAttempts: 0,
      labAttempts: 0,
    },
  ];

  for (const mod of mods) {
    await prisma.modulePerformance.upsert({
      where: {
        studentId_subjectId_moduleNumber: {
          studentId: priya.id,
          subjectId: mod.subjectId,
          moduleNumber: mod.moduleNumber,
        },
      },
      update: {
        moduleName: mod.moduleName,
        quizScore: mod.quizScore,
        labScore: mod.labScore,
        quizAttempts: mod.quizAttempts,
        labAttempts: mod.labAttempts,
      },
      create: { studentId: priya.id, ...mod },
    });
  }

  await prisma.agentArtifact.upsert({
    where: {
      studentId_agentType_artifactType_title: {
        studentId: priya.id,
        agentType: "PLUTO",
        artifactType: "NOTE",
        title: "TCP Congestion Control Summary",
      },
    },
    update: {
      subjectId: cn.id,
      description: "Saved 1 day ago · Slow Start, AIMD, Fast Retransmit",
      content:
        "# TCP Congestion Control\n\n- **Slow Start**: `cwnd` doubles per RTT until `ssthresh`.\n- **Congestion Avoidance**: Linear increase (+1 MSS per RTT).\n- **Fast Retransmit**: Triggered on 3 duplicate ACKs.",
      isAiGenerated: false,
      deepLink: "/artifacts/priya-pluto-tcp",
    },
    create: {
      id: "priya-pluto-tcp",
      studentId: priya.id,
      subjectId: cn.id,
      agentType: "PLUTO",
      artifactType: "NOTE",
      title: "TCP Congestion Control Summary",
      description: "Saved 1 day ago · Slow Start, AIMD, Fast Retransmit",
      content:
        "# TCP Congestion Control\n\n- **Slow Start**: `cwnd` doubles per RTT until `ssthresh`.\n- **Congestion Avoidance**: Linear increase (+1 MSS per RTT).\n- **Fast Retransmit**: Triggered on 3 duplicate ACKs.",
      isAiGenerated: false,
      deepLink: "/artifacts/priya-pluto-tcp",
    },
  });

  await prisma.agentArtifact.upsert({
    where: {
      studentId_agentType_artifactType_title: {
        studentId: priya.id,
        agentType: "KABIR",
        artifactType: "PYQ_PACK",
        title: "GTU CN High-Weightage PYQ Pack",
      },
    },
    update: {
      subjectId: cn.id,
      description: "Compiled PYQ study pack · 10 high-frequency topics",
      content:
        "# Kabir CN PYQ Pack\n\n> **Notice**: AI-compiled revision checklist based on standard curriculum topics.\n\n1. Compare TCP vs UDP headers (7 Marks)\n2. Solve VLSM subnetting for 4 subnets (7 Marks)\n3. Dijkstra Link-State routing trace (7 Marks)",
      isAiGenerated: true,
      deepLink: "/artifacts/priya-kabir-cn-pyq",
    },
    create: {
      id: "priya-kabir-cn-pyq",
      studentId: priya.id,
      subjectId: cn.id,
      agentType: "KABIR",
      artifactType: "PYQ_PACK",
      title: "GTU CN High-Weightage PYQ Pack",
      description: "Compiled PYQ study pack · 10 high-frequency topics",
      content:
        "# Kabir CN PYQ Pack\n\n> **Notice**: AI-compiled revision checklist based on standard curriculum topics.\n\n1. Compare TCP vs UDP headers (7 Marks)\n2. Solve VLSM subnetting for 4 subnets (7 Marks)\n3. Dijkstra Link-State routing trace (7 Marks)",
      isAiGenerated: true,
      deepLink: "/artifacts/priya-kabir-cn-pyq",
    },
  });

  await prisma.studyPlanTask.upsert({
    where: {
      studentId_idempotencyKey: { studentId: priya.id, idempotencyKey: "seed-priya-cn-today" },
    },
    update: {
      title: "Solve 2 GTU Computer Networks PYQ Papers",
      scheduledAt: daysFromNow(0, 19, 30),
      durationMinutes: 90,
      priority: "CRITICAL",
      status: "TODO",
    },
    create: {
      studentId: priya.id,
      subjectId: cn.id,
      idempotencyKey: "seed-priya-cn-today",
      title: "Solve 2 GTU Computer Networks PYQ Papers",
      description: "Focus on TCP Congestion & VLSM numericals.",
      scheduledAt: daysFromNow(0, 19, 30),
      durationMinutes: 90,
      priority: "CRITICAL",
      status: "TODO",
      source: "MANUAL",
    },
  });

  await prisma.studyPlanTask.upsert({
    where: {
      studentId_idempotencyKey: { studentId: priya.id, idempotencyKey: "seed-priya-se-tomorrow" },
    },
    update: {
      title: "COCOMO Numericals Drill",
      scheduledAt: daysFromNow(1, 16, 0),
      durationMinutes: 60,
      priority: "HIGH",
      status: "TODO",
    },
    create: {
      studentId: priya.id,
      subjectId: se.id,
      idempotencyKey: "seed-priya-se-tomorrow",
      title: "COCOMO Numericals Drill",
      description: "Basic & Intermediate COCOMO formulas.",
      scheduledAt: daysFromNow(1, 16, 0),
      durationMinutes: 60,
      priority: "HIGH",
      status: "TODO",
      source: "MANUAL",
    },
  });

  const priyaSessionCount = await prisma.studySession.count({ where: { studentId: priya.id } });
  if (priyaSessionCount === 0) {
    await prisma.studySession.createMany({
      data: [
        {
          studentId: priya.id,
          subjectId: cn.id,
          startedAt: daysFromNow(-2, 18, 0),
          endedAt: daysFromNow(-2, 20, 30),
          durationMinutes: 150,
          sessionType: "READING",
        },
        {
          studentId: priya.id,
          subjectId: se.id,
          startedAt: daysFromNow(-1, 19, 0),
          endedAt: daysFromNow(-1, 21, 0),
          durationMinutes: 120,
          sessionType: "REVISION",
        },
        {
          studentId: priya.id,
          subjectId: cn.id,
          startedAt: daysFromNow(0, 8, 0),
          endedAt: daysFromNow(0, 9, 45),
          durationMinutes: 105,
          sessionType: "QUIZ",
        },
      ],
    });
  }
}

async function seedArjun() {
  const arjun = await prisma.student.upsert({
    where: { slug: "arjun" },
    update: {
      name: "Arjun Kulkarni",
      email: "arjun@brainheaters.demo",
      semester: 4,
      branch: "Computer Engineering",
      university: "Savitribai Phule Pune University",
      regulationYear: "2019",
      dailyTargetMinutes: 150,
      timezone: "Asia/Kolkata",
    },
    create: {
      slug: "arjun",
      name: "Arjun Kulkarni",
      email: "arjun@brainheaters.demo",
      semester: 4,
      branch: "Computer Engineering",
      university: "Savitribai Phule Pune University",
      regulationYear: "2019",
      dailyTargetMinutes: 150,
      timezone: "Asia/Kolkata",
    },
  });

  const daa = await prisma.subject.upsert({
    where: { studentId_code: { studentId: arjun.id, code: "210253" } },
    update: {
      name: "Design & Analysis of Algorithms",
      examDate: daysFromNow(12, 10, 0),
      atktStatus: false,
    },
    create: {
      studentId: arjun.id,
      name: "Design & Analysis of Algorithms",
      code: "210253",
      examDate: daysFromNow(12, 10, 0),
      atktStatus: false,
    },
  });

  const mp = await prisma.subject.upsert({
    where: { studentId_code: { studentId: arjun.id, code: "210254" } },
    update: { name: "Microprocessors", examDate: daysFromNow(16, 10, 0), atktStatus: false },
    create: {
      studentId: arjun.id,
      name: "Microprocessors",
      code: "210254",
      examDate: daysFromNow(16, 10, 0),
      atktStatus: false,
    },
  });

  const materials = [
    {
      subjectId: daa.id,
      materialType: "BH_NOTES" as const,
      title: "DAA Core Asymptotic & Greedy Notes",
      totalPages: 34,
      completedPages: 28,
      totalItems: 4,
      completedItems: 3,
    },
    {
      subjectId: daa.id,
      materialType: "PYQ" as const,
      title: "SPPU DAA Question Papers",
      totalPages: 0,
      completedPages: 0,
      totalItems: 3,
      completedItems: 2,
    },
    {
      subjectId: mp.id,
      materialType: "BH_NOTES" as const,
      title: "80386 Architecture BH Notes",
      totalPages: 26,
      completedPages: 20,
      totalItems: 3,
      completedItems: 2,
    },
  ];

  for (const m of materials) {
    await prisma.studyMaterialProgress.upsert({
      where: {
        studentId_subjectId_materialType_title: {
          studentId: arjun.id,
          subjectId: m.subjectId,
          materialType: m.materialType,
          title: m.title,
        },
      },
      update: {
        totalPages: m.totalPages,
        completedPages: m.completedPages,
        totalItems: m.totalItems,
        completedItems: m.completedItems,
        lastAccessedAt: daysFromNow(-1, 17, 0),
      },
      create: { studentId: arjun.id, ...m, lastAccessedAt: daysFromNow(-1, 17, 0) },
    });
  }

  const mods = [
    {
      subjectId: daa.id,
      moduleNumber: 1,
      moduleName: "Asymptotic Complexity & Recurrences",
      quizScore: 88,
      labScore: 90,
      quizAttempts: 2,
      labAttempts: 1,
    },
    {
      subjectId: daa.id,
      moduleNumber: 2,
      moduleName: "Greedy Algorithms",
      quizScore: 79,
      labScore: 82,
      quizAttempts: 1,
      labAttempts: 1,
    },
    {
      subjectId: daa.id,
      moduleNumber: 3,
      moduleName: "Dynamic Programming",
      quizScore: 44,
      labScore: 50,
      quizAttempts: 1,
      labAttempts: 1,
    },
    {
      subjectId: mp.id,
      moduleNumber: 1,
      moduleName: "80386 Protected Mode & Segmentation",
      quizScore: 76,
      labScore: 80,
      quizAttempts: 1,
      labAttempts: 1,
    },
    {
      subjectId: mp.id,
      moduleNumber: 2,
      moduleName: "Interrupt Descriptor Table",
      quizScore: 51,
      labScore: 58,
      quizAttempts: 1,
      labAttempts: 1,
    },
  ];

  for (const mod of mods) {
    await prisma.modulePerformance.upsert({
      where: {
        studentId_subjectId_moduleNumber: {
          studentId: arjun.id,
          subjectId: mod.subjectId,
          moduleNumber: mod.moduleNumber,
        },
      },
      update: {
        moduleName: mod.moduleName,
        quizScore: mod.quizScore,
        labScore: mod.labScore,
        quizAttempts: mod.quizAttempts,
        labAttempts: mod.labAttempts,
      },
      create: { studentId: arjun.id, ...mod },
    });
  }

  await prisma.agentArtifact.upsert({
    where: {
      studentId_agentType_artifactType_title: {
        studentId: arjun.id,
        agentType: "PLUTO",
        artifactType: "FORMULA_LIST",
        title: "Master Theorem & Recurrence Cheatsheet",
      },
    },
    update: {
      subjectId: daa.id,
      description: "Saved 4 days ago · Time complexity recurrence cases",
      content:
        "# Master Theorem Cheatsheet\n\nFor `T(n) = aT(n/b) + f(n)`:\n- Case 1: `f(n) = O(n^(log_b(a) - e))` -> `Theta(n^log_b(a))`\n- Case 2: `f(n) = Theta(n^log_b(a))` -> `Theta(n^log_b(a) * log n)`\n- Case 3: `f(n) = Omega(n^(log_b(a) + e))` -> `Theta(f(n))`",
      isAiGenerated: false,
      deepLink: "/artifacts/arjun-pluto-master",
    },
    create: {
      id: "arjun-pluto-master",
      studentId: arjun.id,
      subjectId: daa.id,
      agentType: "PLUTO",
      artifactType: "FORMULA_LIST",
      title: "Master Theorem & Recurrence Cheatsheet",
      description: "Saved 4 days ago · Time complexity recurrence cases",
      content:
        "# Master Theorem Cheatsheet\n\nFor `T(n) = aT(n/b) + f(n)`:\n- Case 1: `f(n) = O(n^(log_b(a) - e))` -> `Theta(n^log_b(a))`\n- Case 2: `f(n) = Theta(n^log_b(a))` -> `Theta(n^log_b(a) * log n)`\n- Case 3: `f(n) = Omega(n^(log_b(a) + e))` -> `Theta(f(n))`",
      isAiGenerated: false,
      deepLink: "/artifacts/arjun-pluto-master",
    },
  });

  await prisma.studyPlanTask.upsert({
    where: { studentId_idempotencyKey: { studentId: arjun.id, idempotencyKey: "seed-arjun-dp-1" } },
    update: {
      title: "Practice 0/1 Knapsack & Matrix Chain DP Problems",
      scheduledAt: daysFromNow(1, 18, 0),
      durationMinutes: 60,
      priority: "HIGH",
      status: "TODO",
    },
    create: {
      studentId: arjun.id,
      subjectId: daa.id,
      idempotencyKey: "seed-arjun-dp-1",
      title: "Practice 0/1 Knapsack & Matrix Chain DP Problems",
      description: "Target score lift from 44% to 75%+.",
      scheduledAt: daysFromNow(1, 18, 0),
      durationMinutes: 60,
      priority: "HIGH",
      status: "TODO",
      source: "MANUAL",
    },
  });

  const arjunSessionCount = await prisma.studySession.count({ where: { studentId: arjun.id } });
  if (arjunSessionCount === 0) {
    await prisma.studySession.createMany({
      data: [
        {
          studentId: arjun.id,
          subjectId: daa.id,
          startedAt: daysFromNow(-3, 17, 0),
          endedAt: daysFromNow(-3, 18, 30),
          durationMinutes: 90,
          sessionType: "READING",
        },
        {
          studentId: arjun.id,
          subjectId: mp.id,
          startedAt: daysFromNow(-2, 17, 0),
          endedAt: daysFromNow(-2, 18, 15),
          durationMinutes: 75,
          sessionType: "LAB",
        },
        {
          studentId: arjun.id,
          subjectId: daa.id,
          startedAt: daysFromNow(-1, 17, 0),
          endedAt: daysFromNow(-1, 18, 40),
          durationMinutes: 100,
          sessionType: "QUIZ",
        },
      ],
    });
  }
}

async function seedUniversityRules() {
  const rules = [
    {
      university: "Mumbai University",
      regulationYear: "R-2019",
      ruleType: "ATKT_ELIGIBILITY" as const,
      title: "MU R-2019 ATKT Carry-Forward Illustration (Demo Fixture)",
      ruleText:
        "DEMO FIXTURE ONLY (Not an official circular): For illustrative planning in this demo, clearing pending theory/oral backlog heads in Semester 5 Operating Systems should be verified against your college exam cell and the current Mumbai University Choice Based Credit & Grading System ordinance.",
      sourceUrl: null,
      sourceTitle: "Illustrative Demo Rule Fixture (Verify Official MU Ordinance)",
      verifiedAt: null,
      isOfficial: false,
      isDemoData: true,
    },
    {
      university: "Mumbai University",
      regulationYear: "R-2019",
      ruleType: "PASSING_THRESHOLD" as const,
      title: "MU R-2019 End-Semester Passing Reference (Demo Fixture)",
      ruleText:
        "DEMO FIXTURE ONLY (Not an official circular): Always confirm exact End-Semester Theory, Internal Assessment, and Oral/Practical passing minimums plus grace-mark provisions directly from your official Mumbai University R-2019 syllabus handbook before relying on cutoffs.",
      sourceUrl: null,
      sourceTitle: "Illustrative Demo Rule Fixture (Verify Official MU Ordinance)",
      verifiedAt: null,
      isOfficial: false,
      isDemoData: true,
    },
    {
      university: "Gujarat Technological University",
      regulationYear: "2021",
      ruleType: "ATKT_ELIGIBILITY" as const,
      title: "GTU Remedial & Backlog Planning Reference (Demo Fixture)",
      ruleText:
        "DEMO FIXTURE ONLY (Not an official circular): Check the latest GTU Academic Calendar and Remedial Examination circular on the GTU student portal for official detention/backlog eligibility rules under the 2021 regulation.",
      sourceUrl: null,
      sourceTitle: "Illustrative Demo Rule Fixture (Verify Official GTU Circular)",
      verifiedAt: null,
      isOfficial: false,
      isDemoData: true,
    },
  ];

  for (const r of rules) {
    await prisma.universityRule.upsert({
      where: {
        university_regulationYear_ruleType: {
          university: r.university,
          regulationYear: r.regulationYear,
          ruleType: r.ruleType,
        },
      },
      update: {
        title: r.title,
        ruleText: r.ruleText,
        sourceUrl: r.sourceUrl,
        sourceTitle: r.sourceTitle,
        verifiedAt: r.verifiedAt,
        isOfficial: r.isOfficial,
        isDemoData: r.isDemoData,
      },
      create: r,
    });
  }
}

export async function runSeed() {
  await seedRohan();
  await seedPriya();
  await seedArjun();
  await seedUniversityRules();
}

const isMain = process.argv[1]?.includes("seed");
if (isMain) {
  runSeed()
    .then(async () => {
      console.log("Seed completed successfully (rohan, priya, arjun + university rules).");
      await prisma.$disconnect();
    })
    .catch(async (err) => {
      console.error("Seed failed:", err);
      await prisma.$disconnect();
      process.exit(1);
    });
}
