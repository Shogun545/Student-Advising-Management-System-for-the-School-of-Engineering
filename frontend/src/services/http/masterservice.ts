import { apiClient } from "./apiclient";
import type { Prefix } from "@/src/interfaces/prefix";

export async function getPrefixes(): Promise<Prefix[]> {
  const res = await apiClient.get("/api/master/prefixes");
  return res.data;
}

export async function getMajors(): Promise<any[]> {
  const res = await apiClient.get("/api/master/majors"); 
  return res.data;
}

export async function getDepartments(): Promise<any[]> {
  const res = await apiClient.get("/api/master/departments"); 
  return res.data;
}