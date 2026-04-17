export type MeasurementCategory = 'LENGTH' | 'WEIGHT' | 'TEMPERATURE' | 'VOLUME';
export type DashboardTab = 'OVERVIEW' | 'CONVERT' | 'COMPARE' | 'ARITHMETIC' | 'HISTORY';
export type ArithmeticOperation = 'add' | 'subtract' | 'multiply' | 'divide';

export interface QuantityFormValue {
  value: number;
  unit: string;
}

export interface MeasurementRequest {
  thisQuantityDTO: QuantityFormValue;
  thatQuantityDTO: QuantityFormValue;
}

export interface MeasurementResponse {
  operation: string;
  operand1: string;
  operand2: string | null;
  result: string;
  error?: string;
}
