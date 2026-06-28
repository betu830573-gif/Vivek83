#![no_std]
use soroban_sdk::{contract, contractimpl, contracttype, token, Address, Env, String, Vec};

#[contracttype]
#[derive(Clone)]
pub struct Tier {
    pub name: String,
    pub amount: i128,
    pub interval_secs: u64,
}

#[contracttype]
#[derive(Clone)]
pub struct Subscription {
    pub tier_id: String,
    pub active_until: u64,
    pub token: Address,
}

#[contracttype]
#[derive(Clone)]
pub struct BillingRecord {
    pub timestamp: u64,
    pub amount: i128,
    pub tier_name: String,
    pub success: bool,
}

#[contracttype]
pub enum DataKey {
    Admin,
    Tier(String),
    Subscription(Address),
    Balance(Address),
    Subscribers,
    BillingHistory(Address),
}

#[contract]
pub struct Contract;

#[contractimpl]
impl Contract {
    pub fn init(env: Env, admin: Address) {
        env.storage().instance().set(&DataKey::Admin, &admin);
        env.storage()
            .instance()
            .set(&DataKey::Subscribers, &Vec::<Address>::new(&env));
    }

    pub fn add_tier(env: Env, tier_id: String, name: String, amount: i128, interval_secs: u64) {
        let admin: Address = env.storage().instance().get(&DataKey::Admin).unwrap();
        admin.require_auth();
        env.storage()
            .instance()
            .set(&DataKey::Tier(tier_id), &Tier { name, amount, interval_secs });
    }

    pub fn get_tier(env: Env, tier_id: String) -> Tier {
        env.storage()
            .instance()
            .get(&DataKey::Tier(tier_id))
            .unwrap()
    }

    pub fn subscribe(env: Env, subscriber: Address, tier_id: String, token: Address) {
        subscriber.require_auth();
        // Verify tier exists
        env.storage()
            .instance()
            .get::<_, Tier>(&DataKey::Tier(tier_id.clone()))
            .expect("tier not found");
        let sub = Subscription { tier_id, active_until: 0, token };
        env.storage()
            .persistent()
            .set(&DataKey::Subscription(subscriber.clone()), &sub);
        let mut subs: Vec<Address> = env.storage().instance().get(&DataKey::Subscribers).unwrap();
        subs.push_back(subscriber.clone());
        env.storage().instance().set(&DataKey::Subscribers, &subs);
        env.storage()
            .persistent()
            .set(&DataKey::BillingHistory(subscriber), &Vec::<BillingRecord>::new(&env));
    }

    pub fn deposit(env: Env, from: Address, token: Address, amount: i128) {
        from.require_auth();
        token::Client::new(&env, &token)
            .transfer(&from, &env.current_contract_address(), &amount);
        let bal = env
            .storage()
            .persistent()
            .get::<_, i128>(&DataKey::Balance(from.clone()))
            .unwrap_or(0);
        env.storage()
            .persistent()
            .set(&DataKey::Balance(from), &(bal + amount));
    }

    pub fn process_renewals(env: Env) {
        let subs: Vec<Address> = env.storage().instance().get(&DataKey::Subscribers).unwrap();
        let now = env.ledger().timestamp();
        for i in 0..subs.len() {
            let addr = subs.get(i).unwrap();
            let sub_opt: Option<Subscription> = env
                .storage()
                .persistent()
                .get(&DataKey::Subscription(addr.clone()));
            if let Some(sub) = sub_opt {
                if sub.active_until > now {
                    continue;
                }
                let tier: Tier = env
                    .storage()
                    .instance()
                    .get(&DataKey::Tier(sub.tier_id.clone()))
                    .unwrap();
                let bal = env
                    .storage()
                    .persistent()
                    .get::<_, i128>(&DataKey::Balance(addr.clone()))
                    .unwrap_or(0);
                let mut hist: Vec<BillingRecord> = env
                    .storage()
                    .persistent()
                    .get(&DataKey::BillingHistory(addr.clone()))
                    .unwrap();
                if bal >= tier.amount {
                    let new_bal = bal - tier.amount;
                    env.storage()
                        .persistent()
                        .set(&DataKey::Balance(addr.clone()), &new_bal);
                    let new_until = if sub.active_until == 0 {
                        now + tier.interval_secs
                    } else {
                        sub.active_until + tier.interval_secs
                    };
                    let mut updated = sub.clone();
                    updated.active_until = new_until;
                    env.storage()
                        .persistent()
                        .set(&DataKey::Subscription(addr.clone()), &updated);
                    hist.push_back(BillingRecord {
                        timestamp: now,
                        amount: tier.amount,
                        tier_name: tier.name,
                        success: true,
                    });
                } else {
                    env.storage()
                        .persistent()
                        .remove(&DataKey::Subscription(addr.clone()));
                    hist.push_back(BillingRecord {
                        timestamp: now,
                        amount: tier.amount,
                        tier_name: tier.name,
                        success: false,
                    });
                }
                env.storage()
                    .persistent()
                    .set(&DataKey::BillingHistory(addr), &hist);
            }
        }
    }

    pub fn cancel(env: Env, subscriber: Address) {
        subscriber.require_auth();
        env.storage()
            .persistent()
            .remove(&DataKey::Subscription(subscriber));
    }

    pub fn withdraw(env: Env, to: Address, token: Address, amount: i128) {
        to.require_auth();
        let mut bal = env
            .storage()
            .persistent()
            .get::<_, i128>(&DataKey::Balance(to.clone()))
            .unwrap_or(0);
        assert!(bal >= amount, "insufficient balance");
        bal -= amount;
        env.storage()
            .persistent()
            .set(&DataKey::Balance(to.clone()), &bal);
        token::Client::new(&env, &token)
            .transfer(&env.current_contract_address(), &to, &amount);
    }

    pub fn get_subscription(env: Env, subscriber: Address) -> Option<Subscription> {
        env.storage().persistent().get(&DataKey::Subscription(subscriber))
    }

    pub fn get_balance(env: Env, subscriber: Address) -> i128 {
        env.storage()
            .persistent()
            .get(&DataKey::Balance(subscriber))
            .unwrap_or(0)
    }

    pub fn get_billing_history(env: Env, subscriber: Address) -> Vec<BillingRecord> {
        env.storage()
            .persistent()
            .get(&DataKey::BillingHistory(subscriber))
            .unwrap()
    }
}

mod test;
