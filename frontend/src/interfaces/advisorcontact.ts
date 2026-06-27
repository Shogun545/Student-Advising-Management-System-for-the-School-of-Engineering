export interface AdvisorResponse {
  id: number;
  prefix: string;
  first_name: string;
  last_name: string;
  major: string;
  profile_image: string;
  officeRoom?: string;     
  specialties?: string;   
  is_active: boolean;
  email?: string;        
}