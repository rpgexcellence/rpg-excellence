import { redirect } from "next/navigation";
import { createClient } from "../../../../lib/supabase/server";
import { supplierPortfolioPath } from "../../../../lib/supplier-portfolio-access";
import SupplierManagementBoard from '../../../../components/SupplierManagementBoard';
import { getSupplierManagementBoardSnapshot } from '../actions';

export const metadata = { title: 'Supplier Assurance Portfolio | RPG Excellence' };

export default async function SupplierPortfolioPage() {
  const client = await createClient();
  const { data: { user } } = await client.auth.getUser();
  if (!user) redirect("/portal/login?next=" + encodeURIComponent(supplierPortfolioPath));
  const snapshot = await getSupplierManagementBoardSnapshot();
  return <SupplierManagementBoard snapshot={snapshot} />;
}
