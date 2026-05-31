import React, { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowDown, ArrowUp, RotateCcw, Play, Box, Layers, Code2 } from "lucide-react";

const TOTAL_CELLS = 96;
const BASE_ADDRESS = 1000;

const colours = {
  empty: "bg-slate-100 border-slate-200 text-slate-400",
  code: "bg-blue-200 border-blue-400 text-blue-950",
  static: "bg-purple-200 border-purple-400 text-purple-950",
  stack: "bg-emerald-200 border-emerald-400 text-emerald-950",
  heap: "bg-orange-200 border-orange-400 text-orange-950",
};

const steps = [
  {
    title: "1. Load program code",
    description: "The compiled instructions for Main(), AddScore() and CreateStudent() are loaded into the code section. These are instructions, not variables.",
    apply: () => ({
      code: [0, 1, 2, 3, 4, 5, 6, 7],
      static: [],
      stack: [],
      heap: [],
      labels: {
        0: "Main() code",
        2: "AddScore()",
        5: "CreateStudent()",
      },
      pointers: [],
    }),
  },
  {
    title: "2. Allocate static data",
    description: "Static fields and constants live separately from the stack. They exist for the lifetime of the program.",
    apply: (s) => ({
      ...s,
      static: [8, 9, 10, 11],
      labels: {
        ...s.labels,
        8: "static count",
        10: "const MAX",
      },
    }),
  },
  {
    title: "3. Enter Main()",
    description: "When Main() starts running, a stack frame is created. It stores local variables, parameters and return information for that active method call.",
    apply: (s) => ({
      ...s,
      stack: [88, 89, 90, 91, 92, 93, 94, 95],
      labels: {
        ...s.labels,
        88: "Main frame",
        90: "int total",
        92: "student ref",
      },
    }),
  },
  {
    title: "4. Create object on heap",
    description: "new Student() creates an object on the heap. The local variable in Main() stores a reference to that heap object.",
    apply: (s) => ({
      ...s,
      heap: [48, 49, 50, 51, 52, 53],
      labels: {
        ...s.labels,
        48: "Student object",
        50: "name",
        52: "score",
        92: "student ref →",
      },
      pointers: [{ from: 92, to: 48, label: "reference" }],
    }),
  },
  {
    title: "5. Call AddScore()",
    description: "Calling another method adds a new stack frame above Main(). The stack grows and shrinks as methods are called and returned from.",
    apply: (s) => ({
      ...s,
      stack: [80, 81, 82, 83, 84, 85, 86, 87, ...s.stack],
      labels: {
        ...s.labels,
        80: "AddScore frame",
        82: "parameter s",
        84: "int amount",
      },
      pointers: [...s.pointers, { from: 82, to: 48, label: "parameter ref" }],
    }),
  },
  {
    title: "6. Return from AddScore()",
    description: "When AddScore() finishes, its stack frame is removed. The heap object still exists because Main() still has a reference to it.",
    apply: (s) => ({
      ...s,
      stack: s.stack.filter((i) => i < 80 || i > 87),
      labels: Object.fromEntries(Object.entries(s.labels).filter(([k]) => ![80, 82, 84].includes(Number(k)))),
      pointers: s.pointers.filter((p) => p.from !== 82),
    }),
  },
  {
    title: "7. Lose the object reference",
    description: "If Main() stops referencing the Student object, the heap memory becomes eligible for garbage collection. In C#, the runtime decides when to reclaim it.",
    apply: (s) => ({
      ...s,
      labels: {
        ...s.labels,
        92: "student = null",
        48: "unreferenced object",
      },
      pointers: [],
    }),
  },
  {
    title: "8. Garbage collection",
    description: "The garbage collector may reclaim unreachable heap objects. This is automatic in C#, unlike languages where programmers manually free memory.",
    apply: (s) => ({
      ...s,
      heap: [],
      labels: Object.fromEntries(Object.entries(s.labels).filter(([k]) => ![48, 49, 50, 51, 52, 53].includes(Number(k)))),
    }),
  },
];

function blankState() {
  return { code: [], static: [], stack: [], heap: [], labels: {}, pointers: [] };
}

function getCellType(index, state) {
  if (state.code.includes(index)) return "code";
  if (state.static.includes(index)) return "static";
  if (state.stack.includes(index)) return "stack";
  if (state.heap.includes(index)) return "heap";
  return "empty";
}

function buildState(stepIndex) {
  let state = blankState();
  for (let i = 0; i <= stepIndex; i++) {
    state = steps[i].apply(state);
  }
  return state;
}

export default function MemoryAllocationDemo() {
  const [stepIndex, setStepIndex] = useState(-1);
  const state = useMemo(() => (stepIndex >= 0 ? buildState(stepIndex) : blankState()), [stepIndex]);
  const currentStep = stepIndex >= 0 ? steps[stepIndex] : null;

  const next = () => setStepIndex((s) => Math.min(s + 1, steps.length - 1));
  const prev = () => setStepIndex((s) => Math.max(s - 1, -1));
  const reset = () => setStepIndex(-1);

  const stats = [
    { name: "Code", type: "code", count: state.code.length, note: "program instructions" },
    { name: "Static/Data", type: "static", count: state.static.length, note: "static fields/constants" },
    { name: "Heap", type: "heap", count: state.heap.length, note: "objects created with new" },
    { name: "Stack", type: "stack", count: state.stack.length, note: "active method frames" },
  ];

  return (
    <div className="min-h-screen bg-slate-50 p-6 text-slate-900">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="grid gap-4 md:grid-cols-[1.4fr_1fr] md:items-end">
          <div>
            <Badge className="mb-3">A-Level Computer Science memory model</Badge>
            <h1 className="text-3xl font-bold tracking-tight md:text-5xl">Interactive Memory Allocation Demo</h1>
            <p className="mt-3 max-w-3xl text-base text-slate-600 md:text-lg">
              Step through a simplified program and watch memory addresses fill with code, static data, stack frames and heap objects.
            </p>
          </div>
          <Card className="rounded-2xl shadow-sm">
            <CardContent className="p-4">
              <p className="text-sm font-semibold text-slate-700">Key idea</p>
              <p className="mt-1 text-sm text-slate-600">
                The stack stores active method calls. The heap stores objects. The code section stores instructions. Static data is separate and long-lived.
              </p>
            </CardContent>
          </Card>
        </header>

        <div className="grid gap-6 lg:grid-cols-[330px_1fr]">
          <aside className="space-y-4">
            <Card className="rounded-2xl shadow-sm">
              <CardContent className="space-y-4 p-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold">Controls</h2>
                  <Badge variant="secondary">Step {stepIndex + 1} / {steps.length}</Badge>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <Button onClick={prev} variant="outline" disabled={stepIndex < 0}>Back</Button>
                  <Button onClick={next} disabled={stepIndex === steps.length - 1}>
                    {stepIndex < 0 ? <Play className="mr-2 h-4 w-4" /> : null}Next
                  </Button>
                  <Button onClick={reset} variant="ghost"><RotateCcw className="mr-2 h-4 w-4" />Reset</Button>
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={stepIndex}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="rounded-2xl border bg-white p-4"
                  >
                    <h3 className="font-semibold">{currentStep ? currentStep.title : "Start"}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {currentStep ? currentStep.description : "Press Next to load a simple program into memory."}
                    </p>
                  </motion.div>
                </AnimatePresence>
              </CardContent>
            </Card>

            <Card className="rounded-2xl shadow-sm">
              <CardContent className="space-y-3 p-5">
                <h2 className="text-xl font-semibold">Legend</h2>
                {stats.map((item) => (
                  <div key={item.name} className="flex items-center gap-3 rounded-xl border bg-white p-3">
                    <span className={`h-6 w-6 rounded-md border ${colours[item.type]}`} />
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-medium">{item.name}</span>
                        <Badge variant="outline">{item.count}</Badge>
                      </div>
                      <p className="text-xs text-slate-500">{item.note}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="rounded-2xl shadow-sm">
              <CardContent className="space-y-3 p-5 text-sm text-slate-600">
                <h2 className="text-xl font-semibold text-slate-900">Growth direction</h2>
                <div className="flex items-center gap-2"><ArrowDown className="h-4 w-4" /> Heap usually grows upward in simplified diagrams.</div>
                <div className="flex items-center gap-2"><ArrowUp className="h-4 w-4" /> Stack usually grows downward in simplified diagrams.</div>
                <p className="rounded-xl bg-slate-100 p-3 text-xs">
                  Real operating systems and runtimes are more complex, but this model is useful for understanding variables, references and ADTs.
                </p>
              </CardContent>
            </Card>
          </aside>

          <main className="space-y-4">
            <Card className="rounded-2xl shadow-sm">
              <CardContent className="p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-semibold">Memory address grid</h2>
                    <p className="text-sm text-slate-500">Lower addresses are shown first. Each square represents a block of memory.</p>
                  </div>
                  <div className="flex flex-wrap gap-2 text-sm">
                    <Badge className="gap-1"><Code2 className="h-3 w-3" /> Code</Badge>
                    <Badge variant="secondary" className="gap-1"><Layers className="h-3 w-3" /> Stack frames</Badge>
                    <Badge variant="outline" className="gap-1"><Box className="h-3 w-3" /> Heap objects</Badge>
                  </div>
                </div>

                <div className="grid grid-cols-6 gap-2 sm:grid-cols-8 md:grid-cols-12">
                  {Array.from({ length: TOTAL_CELLS }, (_, index) => {
                    const type = getCellType(index, state);
                    const address = BASE_ADDRESS + index * 4;
                    return (
                      <motion.div
                        key={index}
                        layout
                        initial={{ scale: 0.95, opacity: 0.8 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ type: "spring", stiffness: 260, damping: 20 }}
                        className={`relative min-h-[74px] rounded-xl border p-2 shadow-sm ${colours[type]}`}
                      >
                        <div className="text-[10px] font-mono opacity-75">{address}</div>
                        <div className="mt-1 text-xs font-semibold leading-tight">{state.labels[index] || (type === "empty" ? "free" : type)}</div>
                      </motion.div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-2xl shadow-sm">
              <CardContent className="p-5">
                <h2 className="text-xl font-semibold">References currently shown</h2>
                {state.pointers.length === 0 ? (
                  <p className="mt-2 text-sm text-slate-500">No live references displayed yet.</p>
                ) : (
                  <div className="mt-3 grid gap-3 md:grid-cols-2">
                    {state.pointers.map((p, idx) => (
                      <div key={idx} className="rounded-xl border bg-white p-3 text-sm">
                        <span className="font-mono">{BASE_ADDRESS + p.from * 4}</span>
                        <span className="mx-2">→</span>
                        <span className="font-mono">{BASE_ADDRESS + p.to * 4}</span>
                        <span className="ml-2 text-slate-500">{p.label}</span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="rounded-2xl shadow-sm">
              <CardContent className="p-5">
                <h2 className="text-xl font-semibold">Classroom prompts</h2>
                <div className="mt-3 grid gap-3 md:grid-cols-3">
                  <div className="rounded-xl border bg-white p-4">
                    <p className="font-medium">Where is Main()?</p>
                    <p className="mt-1 text-sm text-slate-600">Its instructions are in code memory. Its active call frame is on the stack.</p>
                  </div>
                  <div className="rounded-xl border bg-white p-4">
                    <p className="font-medium">Where is an object?</p>
                    <p className="mt-1 text-sm text-slate-600">Objects created with new are stored on the heap.</p>
                  </div>
                  <div className="rounded-xl border bg-white p-4">
                    <p className="font-medium">Where is the variable?</p>
                    <p className="mt-1 text-sm text-slate-600">A local reference variable is in the stack frame, pointing to a heap object.</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </main>
        </div>
      </div>
    </div>
  );
}
