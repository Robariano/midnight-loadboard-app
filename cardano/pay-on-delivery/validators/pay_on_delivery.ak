//// USDM pay-on-delivery escrow (referee design).
////
//// The broker locks the load pay in USDM at this script. Funds can leave in
//// exactly three ways:
////
////   Release : Nightlane's delivery proof is valid, the objection window is
////             over, and the full amount goes to the carrier. Nightlane's key
////             can only send the money to the carrier named in the datum.
////   Refund  : the delivery deadline has passed and the broker signs.
////   Cancel  : broker and carrier both sign (mutual cancel).
////
//// Nightlane never holds a key that can move these funds anywhere else and
//// takes no split. Steady Wake bills its carriers separately.
////
//// TESTNET ONLY. Not audited. Do not lock real funds.

use aiken/collection/list
use aiken/crypto.{Signature, VerificationKey, VerificationKeyHash}
use aiken/interval
use aiken/primitive/bytearray
use cardano/address.{VerificationKey as VkCredential}
use cardano/assets.{AssetName, PolicyId}
use cardano/transaction.{InlineDatum, Output, OutputReference, Transaction}

/// Domain tag so a Nightlane signature for this contract can't be reused
/// for anything else Nightlane signs.
pub const proof_tag: ByteArray = "NLPOD1"

pub type EscrowDatum {
  /// Nightlane load ID (also used in the Midnight proof).
  load_id: ByteArray,
  /// Broker who funded the escrow.
  broker: VerificationKeyHash,
  /// Carrier who gets paid on delivery.
  carrier: VerificationKeyHash,
  /// USDM policy and asset name (Preprod test token for now).
  usdm_policy: PolicyId,
  usdm_name: AssetName,
  /// Load pay in USDM base units (6 decimals: 1 USDM = 1_000_000).
  amount: Int,
  /// Earliest release time (POSIX ms): end of the objection window.
  release_after: Int,
  /// After this time (POSIX ms) the broker may refund if not released.
  deadline: Int,
  /// Nightlane's proof key (ed25519, 32 bytes).
  attestor: VerificationKey,
}

pub type Action {
  /// Nightlane's signature over proof_message(load_id, this escrow's UTxO).
  Release { proof: Signature }
  Refund
  Cancel
}

/// The exact bytes Nightlane signs after delivery is confirmed
/// (BOL fingerprint + receiver confirmation checked off-chain / on Midnight):
/// "NLPOD1" ++ load_id ++ escrow tx id ++ escrow output index (2 bytes).
/// Binding the UTxO stops replay of one proof against another escrow.
pub fn proof_message(load_id: ByteArray, own_ref: OutputReference) -> ByteArray {
  proof_tag
    |> bytearray.concat(load_id)
    |> bytearray.concat(own_ref.transaction_id)
    |> bytearray.concat(bytearray.from_int_big_endian(own_ref.output_index, 2))
}

/// True if some output pays the carrier at least `amount` USDM and carries
/// this escrow's output reference as its inline datum. The datum tag stops
/// one payout from satisfying two escrows in the same transaction.
pub fn pays_carrier(
  outputs: List<Output>,
  d: EscrowDatum,
  own_ref: OutputReference,
) -> Bool {
  let tag: Data = own_ref
  list.any(
    outputs,
    fn(o) {
      o.address.payment_credential == VkCredential(d.carrier) && assets.quantity_of(
        o.value,
        d.usdm_policy,
        d.usdm_name,
      ) >= d.amount && o.datum == InlineDatum(tag)
    },
  )
}

// VIA Labs hook: placeholder until VIA Labs shares its Cardano endpoint datum
// schema. A future version may accept the Midnight proof as a VIA Labs
// attestation in a reference input instead of (or alongside) the signature.
// fn check_message_datum(tx: Transaction, d: EscrowDatum) -> Bool { ... }

validator pay_on_delivery {
  spend(
    datum: Option<EscrowDatum>,
    action: Action,
    own_ref: OutputReference,
    tx: Transaction,
  ) {
    expect Some(d) = datum
    when action is {
      Release { proof } -> and {
          crypto.verify_ed25519_signature(
            d.attestor,
            proof_message(d.load_id, own_ref),
            proof,
          ),
          interval.is_entirely_after(tx.validity_range, d.release_after),
          pays_carrier(tx.outputs, d, own_ref),
        }
      Refund -> and {
          interval.is_entirely_after(tx.validity_range, d.deadline),
          list.has(tx.extra_signatories, d.broker),
        }
      Cancel -> and {
          list.has(tx.extra_signatories, d.broker),
          list.has(tx.extra_signatories, d.carrier),
        }
    }
  }

  else(_) {
    fail
  }
}

// ---------------------------------------------------------------------------
// Tests. Test key/signatures were made with ed25519 private key bytes 0..31
// over proof_message("LOAD-0001", tx #"aa"*32 index 0).
// ---------------------------------------------------------------------------

const t_broker: VerificationKeyHash =
  #"b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0"

const t_carrier: VerificationKeyHash =
  #"c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0"

const t_stranger: VerificationKeyHash =
  #"dededededededededededededededededededededededededededede"

const t_usdm_policy: PolicyId =
  #"0d0d0d0d0d0d0d0d0d0d0d0d0d0d0d0d0d0d0d0d0d0d0d0d0d0d0d0d"

const t_attestor: VerificationKey =
  #"03a107bff3ce10be1d70dd18e74bc09967e4d6309ba50d5f1ddc8664125531b8"

const t_good_proof: Signature =
  #"91738fc109818a753d22f9328c67c4225bcc5a64a1d7e8c431b795a7bc72a12057800593b9660296fef07b601c6991a85d3bcf13c519c441957df6c7508cf20d"

/// Valid signature, but for "LOAD-0002" (a different load).
const t_other_load_proof: Signature =
  #"405f968e584cb3c24ece4bd8d12cd1753d86c2b1b9cf943748481cd4292a1588f50ab19b424d11dcb74f34e13ce730f8b521e97d8b260d5416ffb0d4f61cc90f"

fn t_ref() -> OutputReference {
  OutputReference {
    transaction_id: #"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
    output_index: 0,
  }
}

fn t_datum() -> EscrowDatum {
  EscrowDatum {
    load_id: "LOAD-0001",
    broker: t_broker,
    carrier: t_carrier,
    usdm_policy: t_usdm_policy,
    usdm_name: "USDM",
    amount: 1_500_000_000,
    release_after: 1_000,
    deadline: 5_000,
    attestor: t_attestor,
  }
}

fn t_payout(to: VerificationKeyHash, qty: Int, tag: Data) -> Output {
  Output {
    address: address.from_verification_key(to),
    value: assets.from_lovelace(2_000_000)
      |> assets.add(t_usdm_policy, "USDM", qty),
    datum: InlineDatum(tag),
    reference_script: None,
  }
}

fn t_release_tx(payout: Output, from: Int) -> Transaction {
  Transaction {
    ..transaction.placeholder,
    outputs: [payout],
    validity_range: interval.after(from),
  }
}

test release_happy_path() {
  let tag: Data = t_ref()
  let tx = t_release_tx(t_payout(t_carrier, 1_500_000_000, tag), 2_000)
  pay_on_delivery.spend(
    Some(t_datum()),
    Release { proof: t_good_proof },
    t_ref(),
    tx,
  )
}

test release_fails_proof_for_wrong_load_id() fail {
  let tag: Data = t_ref()
  let tx = t_release_tx(t_payout(t_carrier, 1_500_000_000, tag), 2_000)
  pay_on_delivery.spend(
    Some(t_datum()),
    Release { proof: t_other_load_proof },
    t_ref(),
    tx,
  )
}

test release_fails_proof_replayed_on_other_escrow() fail {
  let other_ref = OutputReference { ..t_ref(), output_index: 1 }
  let tag: Data = other_ref
  let tx = t_release_tx(t_payout(t_carrier, 1_500_000_000, tag), 2_000)
  pay_on_delivery.spend(
    Some(t_datum()),
    Release { proof: t_good_proof },
    other_ref,
    tx,
  )
}

test release_fails_short_payout() fail {
  let tag: Data = t_ref()
  let tx = t_release_tx(t_payout(t_carrier, 1_425_000_000, tag), 2_000)
  pay_on_delivery.spend(
    Some(t_datum()),
    Release { proof: t_good_proof },
    t_ref(),
    tx,
  )
}

test release_fails_paid_to_someone_else() fail {
  let tag: Data = t_ref()
  let tx = t_release_tx(t_payout(t_stranger, 1_500_000_000, tag), 2_000)
  pay_on_delivery.spend(
    Some(t_datum()),
    Release { proof: t_good_proof },
    t_ref(),
    tx,
  )
}

test release_fails_payout_missing_escrow_tag() fail {
  let wrong_tag: Data = "not-this-escrow"
  let tx = t_release_tx(t_payout(t_carrier, 1_500_000_000, wrong_tag), 2_000)
  pay_on_delivery.spend(
    Some(t_datum()),
    Release { proof: t_good_proof },
    t_ref(),
    tx,
  )
}

test release_fails_during_objection_window() fail {
  let tag: Data = t_ref()
  let tx = t_release_tx(t_payout(t_carrier, 1_500_000_000, tag), 500)
  pay_on_delivery.spend(
    Some(t_datum()),
    Release { proof: t_good_proof },
    t_ref(),
    tx,
  )
}

test refund_after_deadline_by_broker() {
  let tx =
    Transaction {
      ..transaction.placeholder,
      validity_range: interval.after(6_000),
      extra_signatories: [t_broker],
    }
  pay_on_delivery.spend(Some(t_datum()), Refund, t_ref(), tx)
}

test refund_fails_before_deadline() fail {
  let tx =
    Transaction {
      ..transaction.placeholder,
      validity_range: interval.after(4_000),
      extra_signatories: [t_broker],
    }
  pay_on_delivery.spend(Some(t_datum()), Refund, t_ref(), tx)
}

test refund_fails_without_broker_signature() fail {
  let tx =
    Transaction {
      ..transaction.placeholder,
      validity_range: interval.after(6_000),
      extra_signatories: [t_stranger],
    }
  pay_on_delivery.spend(Some(t_datum()), Refund, t_ref(), tx)
}

test cancel_needs_both_parties() {
  let tx =
    Transaction {
      ..transaction.placeholder,
      extra_signatories: [t_broker, t_carrier],
    }
  pay_on_delivery.spend(Some(t_datum()), Cancel, t_ref(), tx)
}

test cancel_fails_broker_alone() fail {
  let tx =
    Transaction { ..transaction.placeholder, extra_signatories: [t_broker] }
  pay_on_delivery.spend(Some(t_datum()), Cancel, t_ref(), tx)
}
