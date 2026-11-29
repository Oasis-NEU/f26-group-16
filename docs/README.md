# Main schema and example data setup

## Supabase setup

1. Create the users `user@example.com` and `user2@example.com` through the authentication tab (required for example data)
2. Copy the Postgres URL from the studio interface

### Local development

You can set up a local Supabase instance for testing without having to create another cloud project. 

1. Install [Docker Desktop](https://www.docker.com/products/docker-desktop/)
2. Install Supabase CLI with `npm install supabase`
    - Use the `--save-dev` flag to install it in the local project directory instead of system-wide
3. At the project directory, run `npx supabase start` to create the instance
    - Use the URL displayed in the terminal output to access the web interface (which is usually http://localhost:54323)

## Apply SQL files

Use the Postgres URL from your Supabase instance for running the SQL commands.
For example, to apply it onto a local Supabase Studio CLI instance, use this command with Docker installed:

```sh
cat docs/*.sql | docker run -i --rm --network=host alpine/psql 'postgresql://postgres:postgres@127.0.0.1:54322/postgres'
```

To only apply the main schema, use `cat docs/1-main_schema.sql` instead.