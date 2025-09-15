use std::env;

#[derive(Clone)]
pub struct OptimizationConfig {
    pub max_combinations: usize,
}

impl OptimizationConfig {
    pub fn from_env() -> Self {
        let max_combinations = env::var("X10_MAX_OPTIMIZATION_COMBINATIONS")
            .ok()
            .and_then(|s| s.parse::<usize>().ok())
            .unwrap_or(2500);

        Self { max_combinations }
    }
}
