use rust_decimal::Decimal;
use rust_decimal::prelude::{FromPrimitive, ToPrimitive};

#[inline]
pub fn d(val: f64) -> Decimal {
    Decimal::from_f64(val).unwrap_or(Decimal::ZERO)
}

#[inline]
pub fn to_f64(val: Decimal) -> f64 {
    val.to_f64().unwrap_or(0.0)
}
