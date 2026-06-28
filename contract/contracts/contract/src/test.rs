#![cfg(test)]

use super::*;
use soroban_sdk::{token, Env, String};
use soroban_sdk::testutils::{Address as _, Ledger as _};

fn setup() -> (Env, ContractClient<'static>, Address, Address, Address) {
    let env = Env::default();
    env.mock_all_auths();

    let admin = Address::generate(&env);
    let user = Address::generate(&env);
    let token_admin = Address::generate(&env);

    let contract_id = env.register(Contract, ());
    let client = ContractClient::new(&env, &contract_id);

    client.init(&admin);

    // Register a Stellar Asset Contract (test token)
    let sac = env.register_stellar_asset_contract_v2(token_admin.clone());
    let token_addr = sac.address();

    // Mint 1000 tokens to user
    let token_admin_client = token::StellarAssetClient::new(&env, &token_addr);
    token_admin_client.mint(&user, &1000i128);

    (env, client, admin, user, token_addr)
}

#[test]
fn test_init_and_add_tier() {
    let (_env, client, _admin, _user, _token) = setup();

    client.add_tier(
        &String::from_str(&_env, "basic"),
        &String::from_str(&_env, "Basic Plan"),
        &100i128,
        &86400u64, // 1 day
    );

    let tier = client.get_tier(&String::from_str(&_env, "basic"));
    assert_eq!(tier.name, String::from_str(&_env, "Basic Plan"));
    assert_eq!(tier.amount, 100i128);
    assert_eq!(tier.interval_secs, 86400u64);

    // Second tier
    client.add_tier(
        &String::from_str(&_env, "pro"),
        &String::from_str(&_env, "Pro Plan"),
        &500i128,
        &2592000u64, // 30 days
    );

    let pro = client.get_tier(&String::from_str(&_env, "pro"));
    assert_eq!(pro.name, String::from_str(&_env, "Pro Plan"));
    assert_eq!(pro.amount, 500i128);
}

#[test]
fn test_subscribe_and_deposit() {
    let (_env, client, _admin, user, token) = setup();

    client.add_tier(
        &String::from_str(&_env, "basic"),
        &String::from_str(&_env, "Basic Plan"),
        &100i128,
        &86400u64,
    );

    client.subscribe(&user, &String::from_str(&_env, "basic"), &token);

    let sub = client.get_subscription(&user).unwrap();
    assert_eq!(sub.tier_id, String::from_str(&_env, "basic"));
    assert_eq!(sub.active_until, 0); // Not yet charged
    assert_eq!(sub.token, token);

    // Deposit
    client.deposit(&user, &token, &500i128);
    assert_eq!(client.get_balance(&user), 500i128);
}

#[test]
fn test_process_renewals_charges_and_extends() {
    let (env, client, _admin, user, token) = setup();

    let tier_amount = 100i128;
    let interval = 86400u64;

    client.add_tier(
        &String::from_str(&env, "basic"),
        &String::from_str(&env, "Basic Plan"),
        &tier_amount,
        &interval,
    );

    client.subscribe(&user, &String::from_str(&env, "basic"), &token);
    client.deposit(&user, &token, &500i128);

    // Process renewals — should charge 100 from balance of 500
    client.process_renewals();

    assert_eq!(client.get_balance(&user), 400i128);

    let sub = client.get_subscription(&user).unwrap();
    let now = env.ledger().timestamp();
    assert!(sub.active_until >= now);
    assert!(sub.active_until <= now + interval);

    // Check billing history has 1 successful record
    let hist = client.get_billing_history(&user);
    assert_eq!(hist.len(), 1);
    let record = hist.get(0).unwrap();
    assert!(record.success);
    assert_eq!(record.amount, 100i128);
}

#[test]
fn test_auto_cancel_on_low_balance() {
    let (env, client, _admin, user, token) = setup();

    client.add_tier(
        &String::from_str(&env, "basic"),
        &String::from_str(&env, "Basic Plan"),
        &100i128,
        &86400u64,
    );

    // Subscribe but deposit only 50 (less than tier amount)
    client.subscribe(&user, &String::from_str(&env, "basic"), &token);
    client.deposit(&user, &token, &50i128);

    // Process renewals — should auto-cancel
    client.process_renewals();

    // Subscription should be removed
    let sub = client.get_subscription(&user);
    assert!(sub.is_none());

    // Balance should remain (wasn't charged)
    assert_eq!(client.get_balance(&user), 50i128);

    // Billing history should show failed record
    let hist = client.get_billing_history(&user);
    assert_eq!(hist.len(), 1);
    assert!(!hist.get(0).unwrap().success);
}

#[test]
fn test_cancel_subscription() {
    let (_env, client, _admin, user, token) = setup();

    client.add_tier(
        &String::from_str(&_env, "basic"),
        &String::from_str(&_env, "Basic Plan"),
        &100i128,
        &86400u64,
    );

    client.subscribe(&user, &String::from_str(&_env, "basic"), &token);
    client.cancel(&user);

    let sub = client.get_subscription(&user);
    assert!(sub.is_none()); // cancelled, no subscription
}

#[test]
fn test_withdraw() {
    let (_env, client, _admin, user, token) = setup();

    client.deposit(&user, &token, &500i128);
    assert_eq!(client.get_balance(&user), 500i128);

    // Withdraw 200
    client.withdraw(&user, &token, &200i128);
    assert_eq!(client.get_balance(&user), 300i128);
}

#[test]
fn test_multiple_billing_records() {
    let (env, client, _admin, user, token) = setup();

    let tier_amount = 100i128;
    let interval = 86400u64;

    client.add_tier(
        &String::from_str(&env, "basic"),
        &String::from_str(&env, "Basic Plan"),
        &tier_amount,
        &interval,
    );

    client.subscribe(&user, &String::from_str(&env, "basic"), &token);
    client.deposit(&user, &token, &500i128);

    // Process renewals — 1st charge
    client.process_renewals();

    // Jump forward past interval
    let sub = client.get_subscription(&user).unwrap();
    env.ledger().set_timestamp(sub.active_until + 1);

    // Process renewals — 2nd charge
    client.process_renewals();
    assert_eq!(client.get_balance(&user), 300i128);

    // Jump forward again
    let sub = client.get_subscription(&user).unwrap();
    env.ledger().set_timestamp(sub.active_until + 1);

    // 3rd charge
    client.process_renewals();
    assert_eq!(client.get_balance(&user), 200i128);

    // Check billing history has 3 successful records
    let hist = client.get_billing_history(&user);
    assert_eq!(hist.len(), 3);
    for i in 0..3 {
        assert!(hist.get(i).unwrap().success);
    }
}

#[test]
fn test_get_subscription_returns_none_on_not_found() {
    let (_env, client, _admin, _user, _token) = setup();

    let user = Address::generate(&_env);
    let sub = client.get_subscription(&user);
    assert!(sub.is_none());
}
