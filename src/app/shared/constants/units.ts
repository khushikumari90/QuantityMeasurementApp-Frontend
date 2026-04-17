import { MeasurementCategory } from '../../core/models/measurement.model';

export const UNIT_OPTIONS: Record<MeasurementCategory, string[]> = {
  LENGTH: ['FEET', 'INCH', 'YARDS', 'CENTIMETER'],
  WEIGHT: ['KILOGRAM', 'GRAM', 'POUND'],
  TEMPERATURE: ['CELSIUS', 'FAHRENHEIT', 'KELVIN'],
  VOLUME: ['LITRE', 'MILLILITRE', 'GALLON']
};
