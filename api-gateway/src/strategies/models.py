"""
Strategy parameter models.
"""

from pydantic import BaseModel, Field, field_validator


class ParameterRange(BaseModel):
    min: float = Field(..., description="Minimum value")
    max: float = Field(..., description="Maximum value", gt=0)
    step: float = Field(..., description="Step size", gt=0)
    type: str = Field(..., description="Parameter type: 'int' or 'float'")

    @field_validator("max")
    def max_must_be_greater_than_min(cls, v, info):
        if "min" in info.data and v <= info.data["min"]:
            raise ValueError("max must be greater than min")
        return v

    @field_validator("type")
    def type_must_be_valid(cls, v):
        if v not in ["int", "float"]:
            raise ValueError('type must be "int" or "float"')
        return v