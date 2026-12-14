export type MemberId = string & { readonly __brand: "MemberId" };
export const MemberId = (v: string) => v as MemberId;

export interface Clock {
  now(): Date;
}
export const systemClock: Clock = { now: () => new Date() };

export interface Random {
  next(): number;
}
export const mathRandom: Random = { next: () => Math.random() };

export class DomainError extends Error {
  constructor(
    public readonly code: string,
    message?: string,
  ) {
    super(message ?? code);
    this.name = "DomainError";
  }
}

export interface UnitOfWork<Ctx> {
  run<T>(fn: (ctx: Ctx) => Promise<T>): Promise<T>;
}

export interface DomainEvent {
  readonly type: string;
}

export interface EventPublisher {
  publish(events: readonly DomainEvent[]): Promise<void>;
}

type Handler<E extends DomainEvent> = (event: E) => Promise<void> | void;

export class InMemoryEventBus implements EventPublisher {
  private readonly handlers = new Map<string, Handler<DomainEvent>[]>();

  subscribe<E extends DomainEvent>(type: E["type"], handler: Handler<E>): void {
    const list = this.handlers.get(type) ?? [];
    list.push(handler as Handler<DomainEvent>);
    this.handlers.set(type, list);
  }

  async publish(events: readonly DomainEvent[]): Promise<void> {
    for (const event of events) {
      for (const handler of this.handlers.get(event.type) ?? []) {
        try {
          await handler(event);
        } catch (error) {
          console.error(`handler de ${event.type} falhou`, error);
        }
      }
    }
  }
}

export interface IdGenerator {
  next(): string;
}
export const uuidGenerator: IdGenerator = { next: () => crypto.randomUUID() };
