// The one SELECT every order read uses (orders.ts, table-sessions.ts) — its own module so those
// two can share it without importing each other.
export const ORDER_SELECT = `
  SELECT o.id, o.customer_name AS "customerName", o.customer_phone AS "customerPhone", o.order_type AS "orderType",
         o.table_label AS "tableLabel", o.table_id AS "tableId", o.session_id AS "sessionId",
         o.status, o.notes, o.total::float AS total, o.created_at AS "createdAt",
         o.preparing_at AS "preparingAt", o.ready_at AS "readyAt",
         COALESCE(
           (SELECT json_agg(json_build_object('id', oi.id, 'name', oi.name, 'price', oi.price::float, 'quantity', oi.quantity) ORDER BY oi.id)
              FROM restaurant_cafe_management_os.order_items oi WHERE oi.order_id = o.id),
           '[]'
         ) AS items
    FROM restaurant_cafe_management_os.orders o
`;
