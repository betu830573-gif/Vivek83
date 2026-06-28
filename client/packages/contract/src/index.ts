import { Buffer } from "buffer";
import { Address } from "@stellar/stellar-sdk";
import {
  AssembledTransaction,
  Client as ContractClient,
  ClientOptions as ContractClientOptions,
  MethodOptions,
  Result,
  Spec as ContractSpec,
} from "@stellar/stellar-sdk/contract";
import type {
  u32,
  i32,
  u64,
  i64,
  u128,
  i128,
  u256,
  i256,
  Option,
  Timepoint,
  Duration,
} from "@stellar/stellar-sdk/contract";
export * from "@stellar/stellar-sdk";
export * as contract from "@stellar/stellar-sdk/contract";
export * as rpc from "@stellar/stellar-sdk/rpc";

if (typeof window !== "undefined") {
  //@ts-ignore Buffer exists
  window.Buffer = window.Buffer || Buffer;
}


export const networks = {
  testnet: {
    networkPassphrase: "Test SDF Network ; September 2015",
    contractId: "CBQBCPXAJ7C5GW3ADAL3JQWCJJCGFZ7Z2IQLOG4ZKIVB5SOIEYJ7VSWP",
  }
} as const


export interface Tier {
  amount: i128;
  interval_secs: u64;
  name: string;
}

export type DataKey = {tag: "Admin", values: void} | {tag: "Tier", values: readonly [string]} | {tag: "Subscription", values: readonly [string]} | {tag: "Balance", values: readonly [string]} | {tag: "Subscribers", values: void} | {tag: "BillingHistory", values: readonly [string]};


export interface Subscription {
  active_until: u64;
  tier_id: string;
  token: string;
}


export interface BillingRecord {
  amount: i128;
  success: boolean;
  tier_name: string;
  timestamp: u64;
}

export interface Client {
  /**
   * Construct and simulate a init transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  init: ({admin}: {admin: string}, options?: MethodOptions) => Promise<AssembledTransaction<null>>

  /**
   * Construct and simulate a cancel transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  cancel: ({subscriber}: {subscriber: string}, options?: MethodOptions) => Promise<AssembledTransaction<null>>

  /**
   * Construct and simulate a deposit transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  deposit: ({from, token, amount}: {from: string, token: string, amount: i128}, options?: MethodOptions) => Promise<AssembledTransaction<null>>

  /**
   * Construct and simulate a add_tier transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  add_tier: ({tier_id, name, amount, interval_secs}: {tier_id: string, name: string, amount: i128, interval_secs: u64}, options?: MethodOptions) => Promise<AssembledTransaction<null>>

  /**
   * Construct and simulate a get_tier transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_tier: ({tier_id}: {tier_id: string}, options?: MethodOptions) => Promise<AssembledTransaction<Tier>>

  /**
   * Construct and simulate a withdraw transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  withdraw: ({to, token, amount}: {to: string, token: string, amount: i128}, options?: MethodOptions) => Promise<AssembledTransaction<null>>

  /**
   * Construct and simulate a subscribe transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  subscribe: ({subscriber, tier_id, token}: {subscriber: string, tier_id: string, token: string}, options?: MethodOptions) => Promise<AssembledTransaction<null>>

  /**
   * Construct and simulate a get_balance transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_balance: ({subscriber}: {subscriber: string}, options?: MethodOptions) => Promise<AssembledTransaction<i128>>

  /**
   * Construct and simulate a get_subscription transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_subscription: ({subscriber}: {subscriber: string}, options?: MethodOptions) => Promise<AssembledTransaction<Option<Subscription>>>

  /**
   * Construct and simulate a process_renewals transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  process_renewals: (options?: MethodOptions) => Promise<AssembledTransaction<null>>

  /**
   * Construct and simulate a get_billing_history transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_billing_history: ({subscriber}: {subscriber: string}, options?: MethodOptions) => Promise<AssembledTransaction<Array<BillingRecord>>>

}
export class Client extends ContractClient {
  static async deploy<T = Client>(
    /** Options for initializing a Client as well as for calling a method, with extras specific to deploying. */
    options: MethodOptions &
      Omit<ContractClientOptions, "contractId"> & {
        /** The hash of the Wasm blob, which must already be installed on-chain. */
        wasmHash: Buffer | string;
        /** Salt used to generate the contract's ID. Passed through to {@link Operation.createCustomContract}. Default: random. */
        salt?: Buffer | Uint8Array;
        /** The format used to decode `wasmHash`, if it's provided as a string. */
        format?: "hex" | "base64";
      }
  ): Promise<AssembledTransaction<T>> {
    return ContractClient.deploy(null, options)
  }
  constructor(public readonly options: ContractClientOptions) {
    super(
      new ContractSpec([ "AAAAAQAAAAAAAAAAAAAABFRpZXIAAAADAAAAAAAAAAZhbW91bnQAAAAAAAsAAAAAAAAADWludGVydmFsX3NlY3MAAAAAAAAGAAAAAAAAAARuYW1lAAAAEA==",
        "AAAAAAAAAAAAAAAEaW5pdAAAAAEAAAAAAAAABWFkbWluAAAAAAAAEwAAAAA=",
        "AAAAAgAAAAAAAAAAAAAAB0RhdGFLZXkAAAAABgAAAAAAAAAAAAAABUFkbWluAAAAAAAAAQAAAAAAAAAEVGllcgAAAAEAAAAQAAAAAQAAAAAAAAAMU3Vic2NyaXB0aW9uAAAAAQAAABMAAAABAAAAAAAAAAdCYWxhbmNlAAAAAAEAAAATAAAAAAAAAAAAAAALU3Vic2NyaWJlcnMAAAAAAQAAAAAAAAAOQmlsbGluZ0hpc3RvcnkAAAAAAAEAAAAT",
        "AAAAAAAAAAAAAAAGY2FuY2VsAAAAAAABAAAAAAAAAApzdWJzY3JpYmVyAAAAAAATAAAAAA==",
        "AAAAAAAAAAAAAAAHZGVwb3NpdAAAAAADAAAAAAAAAARmcm9tAAAAEwAAAAAAAAAFdG9rZW4AAAAAAAATAAAAAAAAAAZhbW91bnQAAAAAAAsAAAAA",
        "AAAAAAAAAAAAAAAIYWRkX3RpZXIAAAAEAAAAAAAAAAd0aWVyX2lkAAAAABAAAAAAAAAABG5hbWUAAAAQAAAAAAAAAAZhbW91bnQAAAAAAAsAAAAAAAAADWludGVydmFsX3NlY3MAAAAAAAAGAAAAAA==",
        "AAAAAAAAAAAAAAAIZ2V0X3RpZXIAAAABAAAAAAAAAAd0aWVyX2lkAAAAABAAAAABAAAH0AAAAARUaWVy",
        "AAAAAAAAAAAAAAAId2l0aGRyYXcAAAADAAAAAAAAAAJ0bwAAAAAAEwAAAAAAAAAFdG9rZW4AAAAAAAATAAAAAAAAAAZhbW91bnQAAAAAAAsAAAAA",
        "AAAAAAAAAAAAAAAJc3Vic2NyaWJlAAAAAAAAAwAAAAAAAAAKc3Vic2NyaWJlcgAAAAAAEwAAAAAAAAAHdGllcl9pZAAAAAAQAAAAAAAAAAV0b2tlbgAAAAAAABMAAAAA",
        "AAAAAQAAAAAAAAAAAAAADFN1YnNjcmlwdGlvbgAAAAMAAAAAAAAADGFjdGl2ZV91bnRpbAAAAAYAAAAAAAAAB3RpZXJfaWQAAAAAEAAAAAAAAAAFdG9rZW4AAAAAAAAT",
        "AAAAAAAAAAAAAAALZ2V0X2JhbGFuY2UAAAAAAQAAAAAAAAAKc3Vic2NyaWJlcgAAAAAAEwAAAAEAAAAL",
        "AAAAAQAAAAAAAAAAAAAADUJpbGxpbmdSZWNvcmQAAAAAAAAEAAAAAAAAAAZhbW91bnQAAAAAAAsAAAAAAAAAB3N1Y2Nlc3MAAAAAAQAAAAAAAAAJdGllcl9uYW1lAAAAAAAAEAAAAAAAAAAJdGltZXN0YW1wAAAAAAAABg==",
        "AAAAAAAAAAAAAAAQZ2V0X3N1YnNjcmlwdGlvbgAAAAEAAAAAAAAACnN1YnNjcmliZXIAAAAAABMAAAABAAAD6AAAB9AAAAAMU3Vic2NyaXB0aW9u",
        "AAAAAAAAAAAAAAAQcHJvY2Vzc19yZW5ld2FscwAAAAAAAAAA",
        "AAAAAAAAAAAAAAATZ2V0X2JpbGxpbmdfaGlzdG9yeQAAAAABAAAAAAAAAApzdWJzY3JpYmVyAAAAAAATAAAAAQAAA+oAAAfQAAAADUJpbGxpbmdSZWNvcmQAAAA=" ]),
      options
    )
  }
  public readonly fromJSON = {
    init: this.txFromJSON<null>,
        cancel: this.txFromJSON<null>,
        deposit: this.txFromJSON<null>,
        add_tier: this.txFromJSON<null>,
        get_tier: this.txFromJSON<Tier>,
        withdraw: this.txFromJSON<null>,
        subscribe: this.txFromJSON<null>,
        get_balance: this.txFromJSON<i128>,
        get_subscription: this.txFromJSON<Option<Subscription>>,
        process_renewals: this.txFromJSON<null>,
        get_billing_history: this.txFromJSON<Array<BillingRecord>>
  }
}