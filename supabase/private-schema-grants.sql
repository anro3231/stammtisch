-- Required for authenticated users to invoke the public RPC wrappers
-- that delegate to SECURITY DEFINER functions in the private schema.
-- This grants schema name resolution only; it does not grant table access.
GRANT USAGE ON SCHEMA private TO authenticated;
