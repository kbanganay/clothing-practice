# RESULT storefront handover

## One-time setup for the project owner

1. Use the existing RESULT Supabase project with earlier migrations applied. In SQL Editor, run the entire file [202612180001_website_editor.sql](supabase/migrations/202612180001_website_editor.sql) once. It adds public storefront settings to the existing announcement row and allows store admins to edit product names and descriptions. It keeps the existing row-level policies and products.
2. Deploy the updated app to Vercel. Sign in with an existing store admin account. Confirm the Website tab loads the current copy and that a signed-out visitor sees the storefront.
3. Give the new manager their own account. After verifying the account, the database owner can add its Supabase Auth user ID to public.store_admins. Check the manager can sign in and publish before retiring old access. Keep database credentials and infrastructure accounts separate from storefront access.

## Day-to-day editing

| Location | What to do |
| --- | --- |
| Dashboard → Announcement banner | Edit and publish the scrolling message. An empty message hides it. |
| Dashboard → Website → Homepage and collection | Edit the collection link, headings, season line, instructions and buttons. Choose the first product on each rack. Automatic rotation also depends on rack length and visitor motion preferences. |
| Website → Brand story | Change the title and paragraph at the bottom of the homepage. |
| Website → Background images | Choose a landscape JPG, PNG or WebP up to 5 MB for either rack, the story or collection. Reset restores the original photo or video. |
| Website → Shop the Look | Add a portrait, expand Choose products, and select the exact items and colors worn. Use the arrows to reorder photos. Removing all looks hides the section. Restore original looks returns to the bundled set. |
| Inventory | Add products, edit names and descriptions, change images, size charts, prices, sales and stock. Use transparent garment images with the hanger centered for rack views. Changing a product photo does not replace a separately uploaded outfit photo. |
| Accounts, Messages and All purchases | Manage customers, reply to messages and review orders. |

Website edits stay in this dashboard tab until you choose **Publish website**. Publish or discard before leaving the dashboard. Inventory and banner changes use their own save controls. Uploaded storefront images are public. Keep original files and do not upload private customer information.

Check the published result in a fresh storefront tab on phone and desktop. Open each new look and check its linked products. If another manager published first, copy your edits elsewhere and reload before retrying. If publishing stays unavailable, check the migration, admin access and connection.

## Developer tasks

Layout, checkout logic, payment methods, new size or color groups, the 3D logo, video files and authorization rules still require developer changes. Replaced website images remain in the product-images bucket under website/. Review unused files before removing them.
