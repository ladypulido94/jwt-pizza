import React from 'react';
import View from './view';
import { useNavigate } from 'react-router-dom';
import NotFound from './notFound';
import Button from '../components/button';
import ConfirmDialog from '../components/confirmDialog';
import { pizzaService } from '../service/service';
import { Franchise, FranchiseList, Role, Store, User, UserList } from '../service/pizzaService';
import { TrashIcon } from '../icons';

interface Props {
  user: User | null;
}

export default function AdminDashboard(props: Props) {
  const navigate = useNavigate();
  const [franchiseList, setFranchiseList] = React.useState<FranchiseList>({ franchises: [], more: false });
  const [franchisePage, setFranchisePage] = React.useState(0);
  const filterFranchiseRef = React.useRef<HTMLInputElement>(null);
  const isAdmin = Role.isRole(props.user, Role.Admin);
  const [userList, setUserList] = React.useState<UserList>({ users: [], more: false });
  const [userPage, setUserPage] = React.useState(1);
  const [userNameFilter, setUserNameFilter] = React.useState('*');
  const [usersLoading, setUsersLoading] = React.useState(false);
  const [usersError, setUsersError] = React.useState(false);
  const [usersRevision, setUsersRevision] = React.useState(0);
  const [deletingUser, setDeletingUser] = React.useState(false);
  const [deleteError, setDeleteError] = React.useState(false);
  const [userToDelete, setUserToDelete] = React.useState<User | null>(null);

  React.useEffect(() => {
    if (!isAdmin) return;

    let active = true;
    setUsersLoading(true);
    setUsersError(false);
    pizzaService.listUsers(userPage, 10, userNameFilter)
      .then((result) => { if (active) setUserList(result); })
      .catch(() => { if (active) setUsersError(true); })
      .finally(() => { if (active) setUsersLoading(false); });
    return () => { active = false; };
  }, [isAdmin, userPage, userNameFilter, usersRevision]);

  React.useEffect(() => {
    (async () => {
      setFranchiseList(await pizzaService.getFranchises(franchisePage, 3, '*'));
    })();
  }, [props.user, franchisePage]);

  function createFranchise() {
    navigate('/admin-dashboard/create-franchise');
  }

  async function closeFranchise(franchise: Franchise) {
    navigate('/admin-dashboard/close-franchise', { state: { franchise: franchise } });
  }

  async function closeStore(franchise: Franchise, store: Store) {
    navigate('/admin-dashboard/close-store', { state: { franchise: franchise, store: store } });
  }

  async function filterFranchises() {
    setFranchiseList(await pizzaService.getFranchises(franchisePage, 10, `*${filterFranchiseRef.current?.value}*`));
  }

  function filterUsers(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (deletingUser) return;
    const name = String(new FormData(event.currentTarget).get('name') ?? '').trim();
    setUserNameFilter(name ? `*${name}*` : '*');
    setUserPage(1);
  }

  async function deleteUser(user: User) {
    setUserToDelete(null);
    setDeletingUser(true);
    setDeleteError(false);
    try {
      await pizzaService.deleteUser(user.id);
      if (userList.users.length === 1 && !userList.more && userPage > 1) {
        setUserPage(userPage - 1);
      } else {
        setUsersRevision((revision) => revision + 1);
      }
    } catch {
      setDeleteError(true);
    } finally {
      setDeletingUser(false);
    }
  }

  let response = <NotFound />;
  if (isAdmin) {
    response = (
      <View title="Mama Ricci's kitchen">
        <div className="text-start py-8 px-4 sm:px-6 lg:px-8">
          <h3 id="admin-franchises-heading" className="text-neutral-100 text-xl">Franchises</h3>
          <div className="bg-neutral-100 overflow-clip my-4">
            <div className="flex flex-col">
              <div className="-m-1.5 overflow-x-auto">
                <div className="p-1.5 min-w-full inline-block align-middle">
                  <div className="overflow-hidden">
                    <table aria-labelledby="admin-franchises-heading" className="min-w-full divide-y divide-gray-200">
                      <thead className="uppercase text-neutral-100 bg-slate-400 border-b-2 border-gray-500">
                        <tr>
                          {['Franchise', 'Franchisee', 'Store', 'Revenue', 'Action'].map((header) => (
                            <th key={header} scope="col" className="px-6 py-3 text-center text-xs font-medium">
                              {header}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      {franchiseList.franchises.map((franchise, findex) => {
                        return (
                          <tbody key={findex} className="divide-y divide-gray-200">
                            <tr className="border-neutral-500 border-t-2">
                              <td className="text-start px-2 whitespace-nowrap text-l font-mono text-orange-600">{franchise.name}</td>
                              <td className="text-start px-2 whitespace-nowrap text-sm font-normal text-gray-800" colSpan={3}>
                                {franchise.admins?.map((o) => o.name).join(', ')}
                              </td>
                              <td className="px-6 py-1 whitespace-nowrap text-end text-sm font-medium">
                                <button type="button" className="px-2 py-1 inline-flex items-center gap-x-2 text-sm font-semibold rounded-lg border border-1 border-orange-400 text-orange-400  hover:border-orange-800 hover:text-orange-800" onClick={() => closeFranchise(franchise)}>
                                  <TrashIcon />
                                  Close
                                </button>
                              </td>
                            </tr>

                            {franchise.stores.map((store, sindex) => {
                              return (
                                <tr key={sindex} className="bg-neutral-100">
                                  <td className="text-end px-2 whitespace-nowrap text-sm text-gray-800" colSpan={3}>
                                    {store.name}
                                  </td>
                                  <td className="text-end px-2 whitespace-nowrap text-sm text-gray-800">{store.totalRevenue?.toLocaleString()} ₿</td>
                                  <td className="px-6 py-1 whitespace-nowrap text-end text-sm font-medium">
                                    <button type="button" className="px-2 py-1 inline-flex items-center gap-x-2 text-sm font-semibold rounded-lg border border-1 border-orange-400 text-orange-400 hover:border-orange-800 hover:text-orange-800" onClick={() => closeStore(franchise, store)}>
                                      <TrashIcon />
                                      Close
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        );
                      })}
                      <tfoot>
                        <tr>
                          <td className="px-1 py-1">
                            <input type="text" ref={filterFranchiseRef} name="filterFranchise" placeholder="Filter franchises" className="px-2 py-1 text-sm border border-gray-300 rounded-lg" />
                            <button type="submit" className="ml-2 px-2 py-1 text-sm font-semibold rounded-lg border border-orange-400 text-orange-400 hover:border-orange-800 hover:text-orange-800" onClick={filterFranchises}>
                              Submit
                            </button>
                          </td>
                          <td colSpan={4} className="text-end text-sm font-medium">
                            <button className="w-12 p-1 text-sm font-semibold rounded-lg border border-transparent bg-white text-grey border-grey m-1 hover:bg-orange-200 disabled:bg-neutral-300 " onClick={() => setFranchisePage(franchisePage - 1)} disabled={franchisePage <= 0}>
                              «
                            </button>
                            <button className="w-12 p-1 text-sm font-semibold rounded-lg border border-transparent bg-white text-grey border-grey m-1 hover:bg-orange-200 disabled:bg-neutral-300" onClick={() => setFranchisePage(franchisePage + 1)} disabled={!franchiseList.more}>
                              »
                            </button>
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div>
          <Button className="w-36 text-xs sm:text-sm sm:w-64" title="Add Franchise" onPress={createFranchise} />
        </div>
        <section className="px-4 py-8 text-start sm:px-6 lg:px-8">
          <h3 id="admin-users-heading" className="text-xl text-neutral-100">Users</h3>
          <form className="mt-3 flex flex-wrap gap-2" onSubmit={filterUsers}>
            <label htmlFor="filter-users" className="sr-only">Filter users by name</label>
            <input id="filter-users" name="name" type="text" placeholder="Filter users by name" className="rounded-lg border border-gray-300 px-2 py-1 text-sm" />
            <button type="submit" disabled={deletingUser} className="rounded-lg bg-orange-800 px-3 py-1 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-50">Filter users</button>
          </form>
          {usersError && <p role="alert" className="text-neutral-100">Could not load users.</p>}
          {deleteError && <p role="alert" className="text-neutral-100">Could not delete the user.</p>}
          <div className="my-4 overflow-x-auto bg-neutral-100">
            <table aria-labelledby="admin-users-heading" className="min-w-full divide-y divide-gray-200">
              <thead className="border-b-2 border-gray-500 bg-slate-400 text-neutral-100">
                <tr>
                  {['Name', 'Email', 'Role', 'Action'].map((heading) => (
                    <th key={heading} scope="col" className="px-4 py-2 text-start text-sm font-medium">{heading}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 text-sm text-gray-800">
                {userList.users.map((user) => (
                  <tr key={user.id}>
                    <td className="px-4 py-2">{user.name}</td>
                    <td className="px-4 py-2">{user.email}</td>
                    <td className="px-4 py-2">{user.roles?.map(({ role }) => role).join(', ')}</td>
                    <td className="px-4 py-2">
                      <button
                        type="button"
                        aria-label={`Delete ${user.name || user.email}`}
                        className="inline-flex items-center gap-2 rounded-lg border border-orange-800 px-2 py-1 text-orange-800 hover:bg-orange-100 disabled:opacity-50"
                        disabled={usersLoading || deletingUser}
                        onClick={() => setUserToDelete(user)}
                      >
                        <TrashIcon />
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex justify-end gap-2">
            <Button
              title="Previous users"
              className="disabled:opacity-50"
              disabled={usersLoading || deletingUser || userPage === 1}
              onPress={() => setUserPage(userPage - 1)}
            />
            <Button
              title="Next users"
              className="disabled:opacity-50"
              disabled={usersLoading || deletingUser || usersError || !userList.more}
              onPress={() => setUserPage(userPage + 1)}
            />
          </div>
        </section>
        {userToDelete && (
          <ConfirmDialog
            title="Delete user?"
            message={`Delete the account for ${userToDelete.name || userToDelete.email}? This action cannot be undone.`}
            confirmLabel="Delete"
            onCancel={() => setUserToDelete(null)}
            onConfirm={() => deleteUser(userToDelete)}
          />
        )}
      </View>
    );
  }

  return response;
}
