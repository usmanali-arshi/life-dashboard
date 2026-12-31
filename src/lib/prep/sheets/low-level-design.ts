import type { DesignSheet } from '../types';

export const lowLevelDesign: DesignSheet = {
  slug: 'low-level-design',
  title: 'Low Level Design: Principles, OOP, Coordination',
  kind: 'design',
  group: 'low-level-design',
  source: 'Hello Interview — Low Level Design (Design Principles, OOP Concepts, Coordination)',
  sourceUrl: 'https://www.hellointerview.com/learn/low-level-design/in-a-hurry/design-principles',
  tags: ['low-level-design', 'ood', 'solid', 'concurrency', 'producer-consumer', 'staged-coding'],
  updated: '2026-12-30',

  gist: [
    'LLD grades code organisation, not distributed systems. What are the right objects, how do they interact, what methods do they expose, and can the design be extended without rewriting everything. Same interview whether the recruiter calls it LLD or OOD.',
    'The principle most often violated in these interviews is KISS, and the usual cause is a candidate reaching for factories and decorators to show off. Start simple and name the trigger that would make you add complexity. That trade-off narration is what separates a senior answer from a recited one.',
    'Concurrency questions in LLD are almost always producer-consumer in disguise. The default answer is a BOUNDED blocking queue with a worker pool. Say the bound and say why, because the unbounded version is the failure mode being tested for.',
  ],

  numbers: [
    { label: 'Default queue answer', value: 'bounded BlockingQueue' },
    { label: 'Queue sizing rule', value: 'throughput × burst seconds' },
    { label: 'Worked example', value: '100/s × 10s = 1,000' },
    { label: 'Busy-wait cost', value: '8 workers = 8 cores at 100%' },
    { label: 'Sleep-poll cost', value: '~100 ms added latency' },
  ],

  sections: [
    {
      heading: 'The three general principles that carry most interviews',
      tone: 'good',
      points: [
        'KISS. The simplest solution that works is usually right. If a conditional does the job, do not introduce a strategy pattern. If one class handles it without getting messy, do not split it. This is the single most-violated principle in LLD interviews, and interviewers notice over-engineering.',
        'WHEN TO ADD COMPLEXITY: when simplicity stops working. A single class grown to 500 lines with ten responsibilities. A new payment method requiring edits in five places. Name that trigger out loud rather than pre-empting it.',
        'DRY. Pull repeated logic into one place so a rule change or bug fix happens once. But the test is whether the logic is CONCEPTUALLY the same, not textually similar. Forcing unrelated code to share creates artificial coupling where a change to one breaks the other.',
        'DRY CONFLICTS WITH KISS, and saying so is the senior move. The line to use: "I expect this validation in several places, but I am keeping it in the User class for now to avoid early complexity. If it shows up three or four times, we pull it into a shared validator."',
        'YAGNI. Build what is needed now. Do not add valet parking and EV charging to a parking lot unless the requirements ask. You usually guess future requirements wrong and end up maintaining dead code. Design WITH extension in mind; only IMPLEMENT what is needed. "How would you extend this?" is your cue to talk about the modification, not a sign you should have built it already.',
      ],
    },
    {
      heading: 'Two more worth knowing',
      points: [
        'SEPARATION OF CONCERNS. UI should not hold business logic, business logic should not know how data is stored, the data layer should not format strings for display. The classic bad example is a TicTacToe.play() that prints the board, reads input and checks wins in one method. Split into Board, Display and InputHandler and each change is isolated to one class, which is also what makes each part testable alone.',
        'LAW OF DEMETER (least knowledge). A method talks to its immediate friends only. order.getCustomer().getAddress().getZipCode() leaks the internal structure of three objects; put getCustomerZipCode() on Order instead.',
        'METHOD CHAINING IS NOT THE PROBLEM. Fluent interfaces like builder.setName("John").setAge(30).build() are fine because they return the same type. The violation is chaining that traverses through MULTIPLE DIFFERENT object types.',
      ],
    },
    {
      heading: 'SOLID — apply it, do not recite it',
      points: [
        'SRP. A class should have one reason to change. The canonical fix: a Report that generates content, formats PDFs and writes files becomes Report, PDFPrinter and FileStorage. Swapping the PDF library then touches one class.',
        'OCP. Open for extension, closed for modification. A PaymentProcessor with an if/elif chain on payment_type must be edited for every new type. A PaymentMethod interface with CreditCardPayment, PayPalPayment and CryptoPayment means new types are new classes and the processor never changes.',
        'LSP. Subclasses must work wherever the base class works. Penguin extends Bird and throws on fly() is the classic break. Two red flags: a subclass throwing for a method the parent provides, and callers needing if (bird instanceof Penguin). The fix is to split the capability out, so Bird has eat() and FlyingBird adds fly().',
        'ISP. Prefer small focused interfaces. A fat Worker interface forces Robot to implement eat() and sleep() as empty methods, which is the smell. Split into Workable, Feedable, Restable and let classes implement what applies.',
        'DIP. Depend on abstractions. NotificationService should accept a MessageSender through its constructor rather than constructing an EmailSender itself. The "inversion" is about who defines the contract: you define the interface from what the business logic NEEDS, and implementations conform to it, rather than the logic conforming to whatever the implementation provides. Note the distinction they draw: DIP is the principle, dependency injection is a technique for achieving it.',
      ],
    },
    {
      heading: 'The SOLID caveat Hello Interview makes explicitly',
      tone: 'warn',
      points: [
        'SOLID comes from Java\'s era of deep inheritance hierarchies and interface-heavy design. Outside Java and C#, excessive application is falling out of fashion; modern languages favour composition over class hierarchies and functions over interfaces.',
        'DO NOT BREAK KISS TO FORCE SOLID. Apply these when the problem calls for them and recognise when you are adding complexity for its own sake.',
        'YOU DO NOT NEED TO NAME THEM. Use them to guide decisions and reference them briefly when explaining a trade-off. They are tools for thinking, not a checklist to recite.',
        'KNOW THE REGIONAL EXCEPTION. Some interviewers, particularly at large Indian-market companies, do expect you to name patterns and tick off each SOLID letter. Not your target loops, but worth being able to do on request.',
      ],
    },
    {
      heading: 'The four OOP mechanisms, and what each is graded on',
      points: [
        'ENCAPSULATION. Keep data private, control it through methods. Account owns balance and exposes deposit() and withdraw(), so rules like no-negative-balances can actually be enforced. In interviews this is a basic hygiene check: do your classes expose fields directly, and are you returning references to mutable internal collections that callers can modify? If you are returning a collection, return a copy or an unmodifiable view.',
        'ABSTRACTION. Expose what is essential, hide how. Reach for it where there is COMPLEXITY: tangled logic, lots of variations, or requirements hinting at multiple approaches. The hard part is level. Too abstract and the interface is meaningless (doWork(), handleRequest()); too specific and you have not abstracted anything. Think about what operations the caller needs, not how they happen.',
        'POLYMORPHISM. This is what replaces if (type == "credit") and switch (vehicleType). Each object handles itself. If you catch yourself writing type checks or switching on an enum, that is the signal. Be ready to state the trade-off: flexibility and extensibility against flows that are harder to trace and debug as implementations multiply. Tolerance for this varies by company.',
        'INHERITANCE. A tool for sharing stable implementation, and it buys tight coupling. The fragile base class problem is that a parent change can break every child. DEFAULT TO COMPOSITION WITH INTERFACES. In most LLD interviews you do not need inheritance at all.',
      ],
    },
    {
      heading: 'When inheritance works, and when it breaks',
      points: [
        'WORKS: stable shared implementation that subclasses genuinely need. SavingsAccount and CheckingAccount both track balances, deposits, withdrawals and history, identically, and neither needs to override in a way that breaks the parent contract.',
        'BREAKS: using inheritance to model BEHAVIOUR DIFFERENCES. ElectricCar extends Car and overrides start_engine() with completely different logic. Electric cars have no engine and share no useful engine logic. Then a hybrid arrives and neither parent works.',
        'THE FIX IS COMPOSITION. Pull the varying behaviour into its own abstraction: a Drivetrain interface with GasEngine and ElectricMotor, and Car holds one. A hybrid gets two. A hydrogen car is a new Drivetrain. Car never changes.',
        'THE TEST IN ONE LINE: if subclasses need to override methods to provide completely different implementations, you are using the wrong tool.',
      ],
    },
    {
      heading: 'Coordination: the problem being tested',
      points: [
        'THE SETUP IS ALWAYS PRODUCER-CONSUMER. API handlers produce tasks, a worker pool consumes them, something sits in between. Welcome emails, photo resizing, report generation.',
        'BUSY-WAITING IS THE FIRST ANTI-PATTERN. A tight while loop checking an empty queue. Eight workers on eight cores consumes 100% of compute doing nothing, so when tasks arrive there is no CPU left to run them.',
        'SLEEP-POLLING IS THE SECOND. It trades waste for latency: a task arriving 1 ms after a worker sleeps waits nearly 100 ms. Sleep longer and the system feels sluggish; sleep shorter and you are burning CPU again.',
        'THE PRODUCER-FASTER-THAN-CONSUMER FAILURE IS THE ONE THAT KILLS YOU. Every queued task is an object on the heap. An unbounded queue grows until OutOfMemoryError, and that takes down the whole service, not just background processing.',
        'SO THREE THINGS NEED SOLVING: efficient waiting (sleep with no work, wake instantly when work arrives), backpressure (producers slow when consumers cannot keep up), and thread safety of the coordination mechanism itself.',
      ],
    },
    {
      heading: 'Wait/notify — know it, rarely write it',
      points: [
        'THE MECHANISM: a lock protects shared state, a condition variable attaches to that lock. wait() atomically releases the lock and parks the thread at zero CPU. Another thread changes the state and signals; waiters must reacquire the lock before proceeding.',
        'THE while LOOP IS NOT OPTIONAL. On waking you must recheck the condition, because another thread may have consumed what you were waiting for between the notify and your reacquiring the lock. Runtimes can also wake threads spuriously with no notify at all.',
        'THE notify VERSUS notify_all TRAP. With producers and consumers on ONE condition variable, signalling one thread may wake a consumer when it was space that freed up. It sees an empty queue, sleeps again, and the producers that needed to know stay asleep. Nobody progresses.',
        'notify_all IS THE SAFE FIX AND IT IS WASTEFUL. 50 waiters, one can proceed, 49 wake, contend for the lock, recheck, and sleep. That is a lot of context switches.',
        'THE RIGHT ANSWER IS SEPARATE CONDITION VARIABLES. "not empty" for consumers, "not full" for producers. Each signal wakes only the threads that can act on it, and wasted wakeups disappear.',
      ],
      diagram: `with condition:
    while not condition_is_met():
        condition.wait()        # releases lock, sleeps until notified
    do_work()
    condition.notify_all()      # wakes all waiting threads`,
    },
    {
      heading: 'Blocking queues — the default answer',
      tone: 'good',
      points: [
        'WHAT IT IS: a thread-safe queue that blocks on empty (take) and on full (put), using condition variables underneath. Backpressure is built in because producers block when it fills. Efficient waiting is automatic because consumers park when it empties.',
        'SAY THIS: "I will use a bounded blocking queue so consumers wait efficiently and the synchronisation is handled for me. The handler enqueues and returns immediately; workers process asynchronously."',
        'THE BIGGEST MISTAKE IS AN UNBOUNDED QUEUE. LinkedBlockingQueue with no capacity argument has no limit, which brings back the OOM. Always pass a capacity.',
        'SIZING RULE, AND THEY WILL ASK: size for burst tolerance. Workers at 100 tasks/second absorbing a 10-second spike needs 1,000. Too small and producers block constantly, hurting throughput. Too large and you are back to excessive memory under load.',
        'THREE OPTIONS WHEN IT FILLS. put() blocks the producer, for internal pipelines where slowing down is fine. offer(timeout) rejects, for request paths where you cannot stall, returning a 503. offer() with no timeout drops immediately, for lossy workloads like analytics events.',
        'InterruptedException. Both put() and take() throw it, thrown when another thread interrupts yours while blocked. Catching and ignoring it swallows the signal that someone is trying to stop your thread. Either let it propagate or restore the flag with Thread.currentThread().interrupt().',
      ],
      diagram: `class TaskScheduler:
    def __init__(self):
        self._queue = queue.Queue(maxsize=1000)   # BOUNDED

    def submit_task(self, task):
        self._queue.put(task)      # blocks if full

    def worker_loop(self):
        while True:
            task = self._queue.get()   # blocks if empty
            task()`,
    },
    {
      heading: 'Graceful shutdown — the standard follow-up',
      points: [
        'THE PROBLEM: workers are parked in take() forever. How do you stop them?',
        '1. INTERRUPT THE WORKER THREADS. take() wakes and throws InterruptedException; the worker catches it, breaks its loop and exits. Simplest approach.',
        '2. poll WITH A TIMEOUT instead of blocking forever. The worker waits up to the timeout, gets null, and checks a shutdown flag. Workers notice within one timeout period.',
        '3. POISON PILL. Submit one sentinel task per worker. Each processes normally until it pulls a pill, then exits. Use when you cannot interrupt threads or do not want timeouts.',
      ],
    },
    {
      heading: 'The actor model — the alternative to mention',
      points: [
        'WHAT IT IS: each actor has a mailbox, processes messages ONE AT A TIME, and can send messages to other actors. No shared state, no locks inside the handler, because on_receive never runs concurrently with itself.',
        'THE REAL CLAIM: actors do not eliminate synchronisation, they CENTRALISE it at one well-defined boundary, the mailbox, and keep it out of your business logic. You trade scattered locks for one proven queue implementation.',
        'WHERE THEY SHINE: many independent stateful entities that occasionally communicate. Chat sessions, game rooms, order books. Also distribution, since actors share no state, so sending to a remote actor looks the same as a local one. That is what Erlang and Akka are built on.',
        'WHEN NOT TO: simple producer-consumer. A blocking queue is simpler and more direct, and actors add conceptual overhead around message types, lifecycles and delivery guarantees.',
        'THE RULE OF THUMB: "process these tasks in the background" means a blocking queue. "Coordinate many independent entities with their own state" means consider actors.',
        'THEIR COSTS: mailbox overflow is the same problem as an unbounded queue. Message ordering holds from A to B but is undefined when A and C both send to B. Debugging moves from a call stack to message flow. Request-response must be built by hand, since actors are asynchronous.',
      ],
    },
    {
      heading: 'Recognising coordination problems in the wild',
      points: [
        'PATTERN 1 — ASYNC PROCESSING. "This takes too long to do inline." Signup sends a welcome email that takes 500 ms; save the user, enqueue the task, respond immediately. Same shape for image upload with resize and S3, payment with receipt plus inventory plus shipping label, and report generation that outlives a 30-second HTTP timeout.',
        'PATTERN 2 — BURSTY TRAFFIC. "Load comes in spikes." Scaling workers for peak means 1,000 workers idle 99% of the time. Instead, size workers for normal load and let a bounded queue absorb the spike, smoothing a 100x burst into steady processing. News spikes, email campaign clicks, batch job completion fan-out, webhook floods.',
        'THE TRIGGER PHRASES: "process this after the request completes", "this takes too long to do inline", "traffic is unpredictable", "load comes in spikes".',
      ],
    },
  ],

  tradeoffs: [
    {
      axis: 'Inheritance vs composition',
      a: 'Inheritance shares implementation for free and reads naturally when the relationship is a genuine is-a.',
      b: 'Composition keeps classes independent, avoids the fragile base class, and handles hybrids and new variants without touching existing code.',
      pick: 'Default to interfaces plus composition. Use inheritance only for stable shared implementation that subclasses do not need to override. Most LLD problems need none.',
    },
    {
      axis: 'Polymorphism vs explicit branches',
      a: 'Polymorphism is extensible: new type means new class, existing code untouched.',
      b: 'Explicit branches keep the flow visible and traceable, which matters for debugging and onboarding.',
      pick: 'Polymorphism when behaviour varies by type, and state the trade-off aloud rather than asserting it. Tolerance genuinely varies by company.',
    },
    {
      axis: 'DRY vs KISS',
      a: 'Extract early: one place to change, one place to fix.',
      b: 'Duplicate for now: no artificial coupling between things that only look alike.',
      pick: 'Keep it local until it appears three or four times, and say that rule out loud. Naming the conflict is the senior signal.',
    },
    {
      axis: 'Blocking queue vs actors',
      a: 'Blocking queue: simpler, direct, built-in backpressure, the expected answer for producer-consumer.',
      b: 'Actors: no shared state by design, each entity owns its data and processes sequentially, and it distributes across machines.',
      pick: 'Bounded blocking queue by default. Raise actors when asked for alternatives, or when the problem is many stateful entities such as game servers, chat or trading.',
    },
    {
      axis: 'Behaviour when the queue fills',
      a: 'put() blocks the producer: no loss, but the caller stalls.',
      b: 'offer(timeout) rejects with a 503, or offer() drops immediately: caller stays responsive, work is lost or deferred.',
      pick: 'Block on internal pipelines. On a request path use offer(timeout) and return an error. Drop only for lossy workloads like analytics.',
    },
  ],

  quickfire: [
    { q: 'Interviewer says "how would you extend this?"', a: 'That is the cue to DESCRIBE the modification, not evidence you should have pre-built it. YAGNI means design with extension in mind, implement only what is needed.' },
    { q: 'Why is "CA" not a thing for class design either?', a: 'Wrong sheet, but the analogous trap is real: you cannot have maximum flexibility and maximum simplicity at once. Name which you chose and why.' },
    { q: 'Default answer to any producer-consumer question?', a: 'A bounded blocking queue with a worker pool. put() for producers, take() for consumers. State the bound and how you sized it.' },
    { q: 'How do you size the queue?', a: 'Sustainable throughput multiplied by the burst duration you want to absorb. 100 tasks/second over a 10-second spike is 1,000.' },
    { q: 'Why not one condition variable for producers and consumers?', a: 'A signal can wake a thread waiting on the wrong condition, which sleeps again while the thread that could act stays parked. Use separate "not empty" and "not full" conditions.' },
    { q: 'Why must wait() sit inside a while loop?', a: 'Another thread may have consumed the thing you were notified about before you reacquired the lock, and runtimes can wake threads spuriously with no notify at all.' },
    { q: 'Subclass throws NotImplementedError for a parent method. What is wrong?', a: 'LSP violation. Split the capability into its own interface so only classes that have the behaviour implement it.' },
    { q: 'You see switch (vehicleType). What is the fix?', a: 'Polymorphism. Put the varying behaviour on the type itself, so adding a vehicle is a new class and the caller never changes.' },
    { q: 'A class returns its internal list. Why does that matter?', a: 'Encapsulation break: callers can mutate your state behind your back and your invariants stop holding. Return a copy or an unmodifiable view.' },
    { q: 'What do you do with InterruptedException?', a: 'Propagate it, or catch it and restore the flag with Thread.currentThread().interrupt(). Never swallow it, or you destroy the shutdown signal.' },
    { q: 'Single most common failure in LLD interviews?', a: 'Over-engineering. Factories, builders and decorators where a basic class would do. Start simple and name the trigger that would make you refactor.' },
  ],
};
