import axios from "axios";
import dataProviderSimpleRest from "@refinedev/simple-rest";
import { API_BASE } from "@/lib/api";

const axiosInstance = axios.create({ withCredentials: true });
export const dataProvider = dataProviderSimpleRest(API_BASE, axiosInstance);