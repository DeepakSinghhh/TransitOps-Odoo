export type Vehicle = {
  id: string
  reg_no: string
  model: string
  type: string
  max_capacity: number
  odometer: number
  acquisition_cost: number
  status: 'Available' | 'On Trip' | 'In Shop' | 'Retired'
  region: string
}

export type Driver = {
  id: string
  name: string
  license_no: string
  license_category: string
  license_expiry: string
  contact: string
  safety_score: number
  status: 'Available' | 'On Trip' | 'Off Duty' | 'Suspended'
}

export type Trip = {
  id: string
  code: string
  source: string
  destination: string
  vehicle_id: string | null
  driver_id: string | null
  cargo_weight: number
  planned_distance: number
  status: 'Draft' | 'Dispatched' | 'Completed' | 'Cancelled'
  actual_odometer: number | null
  fuel_consumed: number | null
}
