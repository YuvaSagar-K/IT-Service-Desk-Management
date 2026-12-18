const bcrypt = require('bcrypt');
const pool = require('./pool');

async function seed() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Check if already seeded
    const userCount = await client.query('SELECT COUNT(*)::int AS count FROM users');
    if (userCount.rows[0].count > 0) {
      console.log('Database already contains users. Skipping seed.');
      await client.query('ROLLBACK');
      return;
    }

    // 1. Departments
    const deptNames = [
      ['IT Operations', 'Infrastructure, service desk, and endpoint management'],
      ['Engineering', 'Software engineering and platform teams'],
      ['Human Resources', 'People operations and talent acquisition'],
      ['Finance', 'Accounting, procurement, and payroll'],
      ['Sales & Marketing', 'Revenue operations and brand marketing'],
    ];

    const deptMap = {};
    for (const [name, description] of deptNames) {
      const res = await client.query(
        'INSERT INTO departments (name, description) VALUES ($1, $2) RETURNING id, name',
        [name, description]
      );
      deptMap[name] = res.rows[0].id;
    }

    // 2. Demo Users (development seed only)
    const demoPassword = process.env.SEED_DEMO_PASSWORD || 'Demo@12345';
    const passwordHash = await bcrypt.hash(demoPassword, 10);

    const usersToSeed = [
      {
        email: 'admin@servicedesk.local',
        role: 'admin',
        code: 'EMP-1001',
        name: 'Aarav Mehta',
        phone: '+1-555-0101',
        dept: 'IT Operations',
        designation: 'IT Service Desk Manager',
        joiningDate: '2023-01-15',
        supportCategories: [],
      },
      {
        email: 'support1@servicedesk.local',
        role: 'it_support',
        code: 'EMP-1002',
        name: 'Priya Nair',
        phone: '+1-555-0102',
        dept: 'IT Operations',
        designation: 'Senior Systems Technician',
        joiningDate: '2023-04-10',
        supportCategories: ['Hardware', 'Network', 'Printer'],
      },
      {
        email: 'support2@servicedesk.local',
        role: 'it_support',
        code: 'EMP-1003',
        name: 'Daniel Brooks',
        phone: '+1-555-0103',
        dept: 'IT Operations',
        designation: 'Application Support Specialist',
        joiningDate: '2023-08-22',
        supportCategories: ['Software', 'Email', 'Account Access'],
      },
      {
        email: 'employee1@servicedesk.local',
        role: 'employee',
        code: 'EMP-2001',
        name: 'Maya Lin',
        phone: '+1-555-0201',
        dept: 'Engineering',
        designation: 'Full-Stack Developer',
        joiningDate: '2024-02-01',
        supportCategories: [],
      },
      {
        email: 'employee2@servicedesk.local',
        role: 'employee',
        code: 'EMP-2002',
        name: 'Rohan Kapoor',
        phone: '+1-555-0202',
        dept: 'Finance',
        designation: 'Financial Analyst',
        joiningDate: '2024-05-14',
        supportCategories: [],
      },
      {
        email: 'employee3@servicedesk.local',
        role: 'employee',
        code: 'EMP-2003',
        name: 'Elena Rostova',
        phone: '+1-555-0203',
        dept: 'Human Resources',
        designation: 'HR Business Partner',
        joiningDate: '2024-07-08',
        supportCategories: [],
      },
    ];

    const userMap = {};
    const empMap = {};

    for (const u of usersToSeed) {
      const userRes = await client.query(
        'INSERT INTO users (email, password_hash, role, is_active) VALUES ($1, $2, $3, TRUE) RETURNING id',
        [u.email, passwordHash, u.role]
      );
      const userId = userRes.rows[0].id;
      userMap[u.email] = userId;

      const empRes = await client.query(
        `INSERT INTO employees (
          user_id, employee_code, full_name, phone, department_id, designation, joining_date, support_categories, account_status
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'active') RETURNING id`,
        [
          userId,
          u.code,
          u.name,
          u.phone,
          deptMap[u.dept],
          u.designation,
          u.joiningDate,
          u.supportCategories,
        ]
      );
      empMap[u.email] = empRes.rows[0].id;
    }

    // 3. IT Assets
    const assetsToSeed = [
      ['AST-0001', 'MacBook Pro 14 M3', 'Laptop', 'Apple', 'MacBook Pro 14', 'SN-MBP-88412', '2024-01-10', '2027-01-10', 'New', 'Allocated', 'Engineering primary workstation'],
      ['AST-0002', 'Dell Latitude 7440', 'Laptop', 'Dell', 'Latitude 7440', 'SN-DL-55219', '2024-03-18', '2027-03-18', 'Good', 'Allocated', 'Finance laptop with numeric keypad'],
      ['AST-0003', 'Dell UltraSharp 27 4K', 'Monitor', 'Dell', 'U2723QE', 'SN-MON-33104', '2024-01-12', '2027-01-12', 'New', 'Allocated', 'USB-C hub 4K display'],
      ['AST-0004', 'ThinkPad X1 Carbon Gen 11', 'Laptop', 'Lenovo', 'X1 Carbon', 'SN-TP-99201', '2024-06-05', '2027-06-05', 'New', 'Available', 'Ready for onboarding'],
      ['AST-0005', 'Logitech MX Keys S', 'Keyboard', 'Logitech', 'MX Keys S', 'SN-KB-10294', '2024-04-20', '2026-04-20', 'Good', 'Available', 'Wireless backlit keyboard'],
      ['AST-0006', 'HP LaserJet Pro M404dn', 'Printer', 'HP', 'LaserJet M404dn', 'SN-PR-44812', '2023-09-01', '2026-09-01', 'Fair', 'Under Maintenance', 'Paper feed roller service'],
      ['AST-0007', 'Cisco Meraki MX67', 'Router', 'Cisco', 'Meraki MX67', 'SN-RT-77410', '2023-11-11', '2028-11-11', 'Good', 'Available', 'Branch office spare security appliance'],
    ];

    const assetMap = {};
    for (const a of assetsToSeed) {
      const res = await client.query(
        `INSERT INTO assets (
          asset_code, asset_name, category, brand, model, serial_number, purchase_date, warranty_expiry, condition, status, description
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id, asset_code`,
        a
      );
      assetMap[a[0]] = res.rows[0].id;
    }

    // 4. Asset Allocations
    await client.query(
      `INSERT INTO asset_allocations (
        asset_id, employee_id, allocated_by, allocation_date, expected_return_date, condition_on_issue, notes, status
      ) VALUES
      ($1, $2, $3, '2024-02-02', '2027-02-02', 'New', 'Issued during engineering onboarding', 'Active'),
      ($4, $5, $3, '2024-05-15', '2027-05-15', 'Good', 'Issued for finance reporting', 'Active'),
      ($6, $2, $3, '2024-02-02', '2027-02-02', 'New', 'Dual monitor setup', 'Active')`,
      [
        assetMap['AST-0001'],
        empMap['employee1@servicedesk.local'],
        userMap['admin@servicedesk.local'],
        assetMap['AST-0002'],
        empMap['employee2@servicedesk.local'],
        assetMap['AST-0003'],
      ]
    );

    // 5. Tickets
    const ticketsToSeed = [
      {
        num: 'TKT-2026-0001',
        title: 'VPN client fails to connect on macOS',
        desc: 'After updating macOS, the corporate WireGuard VPN disconnects after 10 seconds with a handshake timeout.',
        cat: 'Network',
        prio: 'High',
        type: 'Incident',
        status: 'In Progress',
        req: userMap['employee1@servicedesk.local'],
        tech: userMap['support1@servicedesk.local'],
        asset: assetMap['AST-0001'],
        resNotes: null,
      },
      {
        num: 'TKT-2026-0002',
        title: 'Request Adobe Acrobat Pro license for Finance',
        desc: 'Need PDF editing and e-signature access for Q4 vendor contracts.',
        cat: 'Software',
        prio: 'Medium',
        type: 'Service Request',
        status: 'Assigned',
        req: userMap['employee2@servicedesk.local'],
        tech: userMap['support2@servicedesk.local'],
        asset: assetMap['AST-0002'],
        resNotes: null,
      },
      {
        num: 'TKT-2026-0003',
        title: '3rd Floor Printer jamming on duplex jobs',
        desc: 'HP LaserJet M404dn jams whenever double-sided printing is selected.',
        cat: 'Printer',
        prio: 'Low',
        type: 'Incident',
        status: 'Open',
        req: userMap['employee3@servicedesk.local'],
        tech: null,
        asset: assetMap['AST-0006'],
        resNotes: null,
      },
      {
        num: 'TKT-2026-0004',
        title: 'Shared HR mailbox permissions missing',
        desc: 'Unable to send replies from hr-onboarding@company.local after role update.',
        cat: 'Email',
        prio: 'Critical',
        type: 'Access Request',
        status: 'Resolved',
        req: userMap['employee3@servicedesk.local'],
        tech: userMap['support2@servicedesk.local'],
        asset: null,
        resNotes: 'Re-granted SendAs and FullAccess permissions on Exchange group and verified delivery.',
      },
    ];

    for (const t of ticketsToSeed) {
      const tRes = await client.query(
        `INSERT INTO tickets (
          ticket_number, title, description, category, priority, issue_type, status, requester_id, assigned_to, asset_id, resolution_notes, resolved_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id`,
        [
          t.num,
          t.title,
          t.desc,
          t.cat,
          t.prio,
          t.type,
          t.status,
          t.req,
          t.tech,
          t.asset,
          t.resNotes,
          t.status === 'Resolved' ? new Date() : null,
        ]
      );
      const ticketId = tRes.rows[0].id;

      await client.query(
        `INSERT INTO ticket_history (ticket_id, changed_by, field_name, old_value, new_value, note)
         VALUES ($1, $2, 'status', NULL, 'Open', 'Ticket created')`,
        [ticketId, t.req]
      );

      if (t.tech) {
        await client.query(
          `INSERT INTO ticket_assignments (ticket_id, technician_id, assigned_by, is_active)
           VALUES ($1, $2, $3, TRUE)`,
          [ticketId, t.tech, userMap['admin@servicedesk.local']]
        );
      }
    }

    // 6. Notifications & Audit Logs
    await client.query(
      `INSERT INTO notifications (user_id, title, message, type, entity_type, entity_id)
       VALUES
       ($1, 'Ticket Assigned', 'TKT-2026-0001 has been assigned to you.', 'info', 'ticket', 1),
       ($2, 'Ticket Resolved', 'Your ticket TKT-2026-0004 has been marked Resolved.', 'success', 'ticket', 4)`,
      [userMap['support1@servicedesk.local'], userMap['employee3@servicedesk.local']]
    );

    await client.query(
      `INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, details)
       VALUES ($1, 'SEED_INITIALIZED', 'system', NULL, '{"message": "Development seed data initialized"}'::jsonb)`,
      [userMap['admin@servicedesk.local']]
    );

    await client.query('COMMIT');
    console.log('Seed completed successfully.');
    console.log('Demo accounts (password: ' + demoPassword + '):');
    console.log('  Admin:      admin@servicedesk.local');
    console.log('  IT Support: support1@servicedesk.local / support2@servicedesk.local');
    console.log('  Employee:   employee1@servicedesk.local / employee2@servicedesk.local / employee3@servicedesk.local');
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
