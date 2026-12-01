ALTER TABLE employees
  ADD COLUMN academic_year VARCHAR(20) NOT NULL DEFAULT '3rd Year' AFTER joining_date,
  ADD COLUMN branch VARCHAR(40) NOT NULL DEFAULT 'CSE' AFTER academic_year;
