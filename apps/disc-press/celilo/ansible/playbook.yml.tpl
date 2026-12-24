---
- name: Deploy the disc press
  hosts: disc-press
  become: true
  gather_facts: true
  roles:
    - role: disc_press
